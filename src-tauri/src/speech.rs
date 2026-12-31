use super::*;
const CATALOG: &str = include_str!("../../src/speech.json");
fn catalog() -> Value {
    serde_json::from_str(CATALOG).unwrap()
}
fn device<'a>(engine: &str, requested: &'a str) -> &'a str {
    if matches!(engine, "qasr" | "qtts" | "cohere") && requested == "cuda" {
        "cuda"
    } else {
        "cpu"
    }
}
fn runtime(root: &Path, engine: &str, requested: &str) -> PathBuf {
    root.join("speech")
        .join(format!("{}-{}", engine, device(engine, requested)))
}
fn compatible(path: &Path, engine: &str) -> bool {
    if !path.is_dir() { return false; }
    match engine {
        "whisper" => path.join("model.bin").is_file() && path.join("config.json").is_file() && path.join("tokenizer.json").is_file(),
        "piper" => fs::read_dir(path).ok().is_some_and(|rows| rows.flatten().any(|item| {
            let p=item.path();
            p.extension().is_some_and(|e|e=="onnx") && PathBuf::from(format!("{}.json",p.display())).is_file()
        })),
        "qasr" | "qtts" | "cohere" => {
            let config=fs::read_to_string(path.join("config.json")).ok().and_then(|s|serde_json::from_str::<Value>(&s).ok());
            let expected=match engine { "qasr"=>"qwen3_asr","qtts"=>"qwen3_tts",_=>"cohere_asr_v2" };
            config.as_ref().and_then(|v|v["model_type"].as_str())==Some(expected)
                && (path.join("model.safetensors").is_file() || path.join("model.safetensors.index.json").is_file())
        },
        _ => false,
    }
}
#[tauri::command]
pub fn speech_status(app: tauri::AppHandle, device: String, external: Option<String>, selected: Option<String>) -> Value {
    let base = root(&app);
    let dir = base.join("models/speech");
    let engine = engine_dir(&base);
    let _ = fs::create_dir_all(&dir);
    let mut found = json!({});
    for (id, m) in catalog().as_object().unwrap() {
        let weights = m["files"].as_array().unwrap().iter().all(|f| {
            dir.join(id)
                .join(f[0].as_str().unwrap())
                .metadata()
                .is_ok_and(|v| v.is_file() && Some(v.len()) == f[1].as_u64())
        });
        let env = runtime(&engine, m["engine"].as_str().unwrap(), &device);
        found[id] = json!({"weights":weights,"ready":weights&&env.join("speech-ready").is_file()&&env.join("Scripts/python.exe").is_file()});
    }
    if let (Some(path), Some(id)) = (external, selected) {
        if let Some(engine) = catalog()[&id]["engine"].as_str() {
            let weights = compatible(Path::new(&path), engine);
            let env = runtime(&engine_dir(&base), engine, &device);
            found[&id] = json!({"weights":weights,"ready":weights && env.join("speech-ready").is_file() && env.join("Scripts/python.exe").is_file()});
        }
    }
    json!({"models":found,"folder":dir})
}
#[tauri::command]
pub async fn save_speech(format: String, text: String) -> Result<bool, String> {
    if !matches!(format.as_str(), "txt" | "srt" | "vtt" | "json") {
        return Err("Unsupported transcript format".into());
    }
    let Some(file) = rfd::AsyncFileDialog::new()
        .add_filter("Transcript", &[format.as_str()])
        .set_file_name(format!("Transcript.{format}"))
        .save_file()
        .await
    else {
        return Ok(false);
    };
    if file.path().extension().and_then(|v| v.to_str()) != Some(&format) {
        return Err("Keep the chosen extension".into());
    }
    fs::write(file.path(), text).map_err(|e| e.to_string())?;
    Ok(true)
}
fn child(
    cmd: &mut Command,
    updates: &Channel<String>,
    payload: Option<Value>,
) -> Result<Value, String> {
    if CANCELLED.load(Ordering::SeqCst) {
        return Err("Cancelled".into());
    }
    let mut p = cmd
        .creation_flags(NO_WINDOW)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| e.to_string())?;
    *PID.lock().unwrap() = Some(p.id());
    let err = p.stderr.take().unwrap();
    let log = std::thread::spawn(move || {
        BufReader::new(err)
            .lines()
            .map_while(Result::ok)
            .collect::<Vec<_>>()
            .join("\n")
    });
    let mut stdin = p.stdin.take().unwrap();
    if let Some(data) = payload {
        let _ = writeln!(stdin, "{data}");
    }
    drop(stdin);
    let mut result = None;
    for line in BufReader::new(p.stdout.take().unwrap())
        .lines()
        .map_while(Result::ok)
    {
        if let Ok(v) = serde_json::from_str::<Value>(&line) {
            if let Some(s) = v.as_str() {
                let _ = updates.send(s.into());
            } else if v.is_object() {
                result = Some(v)
            }
        }
    }
    let status = p.wait();
    *PID.lock().unwrap() = None;
    let errors = log.join().unwrap_or_default();
    if CANCELLED.load(Ordering::SeqCst) {
        return Err("Cancelled".into());
    }
    if !status.map_err(|e| e.to_string())?.success() {
        return Err(errors
            .chars()
            .rev()
            .take(1000)
            .collect::<Vec<_>>()
            .into_iter()
            .rev()
            .collect());
    }
    if let Some(msg) = result.as_ref().and_then(|v| v["error"].as_str()) {
        return Err(msg.into());
    }
    Ok(result.unwrap_or(Value::Null))
}
pub fn execute(
    root: &Path,
    base: &Path,
    data: &Value,
    updates: &Channel<String>,
) -> Result<Value, String> {
    let id = data["id"].as_str().ok_or("Choose a speech model")?;
    let catalog = catalog();
    let m = &catalog[id];
    let engine = m["engine"].as_str().ok_or("Unknown speech weight")?;
    let env = runtime(root, engine, data["device"].as_str().unwrap_or("cpu"));
    let py = env.join("Scripts/python.exe");
    let uv = root.join("uv.exe");
    let external = data["external"].as_str().filter(|s|!s.is_empty());
    let folder = if let Some(path)=external {
        let path=PathBuf::from(path);
        if !compatible(&path,engine) { return Err("This folder does not contain compatible weights for the selected speech engine.".into()); }
        path
    } else { base.join("models/speech").join(id) };
    if data["op"] == "run" && !env.join("speech-ready").is_file() {
        return Err("Install the speech runtime first".into());
    }
    if data["op"] == "install" {
        if !uv.is_file() {
            let _ = updates.send("Preparing private speech installer".into());
            child(Command::new("powershell.exe").current_dir(root).args(["-NoProfile","-NonInteractive","-Command",r#"
$ErrorActionPreference='Stop'
Invoke-WebRequest -UseBasicParsing https://github.com/astral-sh/uv/releases/download/0.9.18/uv-x86_64-pc-windows-msvc.zip -OutFile uv.zip
if ((Get-FileHash uv.zip).Hash -ne '28cbe5d30907a774bfe27a517a39b494ec6f7d3816bda8bbf6f9645490449182'){throw 'Installer checksum mismatch'}
Expand-Archive uv.zip -DestinationPath . -Force
"#]),updates,None)?;
        }
        if !py.is_file() {
            let _ = updates.send("Preparing private Python 3.12 for speech".into());
            child(
                Command::new(&uv)
                    .current_dir(root)
                    .env("UV_PYTHON_INSTALL_DIR", root.join("python"))
                    .env("UV_PYTHON_BIN_DIR", root.join("python/bin"))
                    .args([
                        "venv",
                        "--allow-existing",
                        "--managed-python",
                        "--python",
                        "3.12",
                    ])
                    .arg(&env),
                updates,
                None,
            )?;
        }
    } else if data["op"] != "run" {
        return Err("Unknown speech action".into());
    }
    if !py.is_file() {
        return Err("Install the speech runtime first".into());
    }
    if CANCELLED.load(Ordering::SeqCst) {
        return Err("Cancelled".into());
    }
    let frontend = root.join("speech-arabic");
    if engine == "voca" {
        for (name, content) in [
            ("tiny_voca_ar/__init__.py", ""),
            ("tiny_voca_ar/text.py", include_str!("../../engine/arabic/tiny_voca_ar/text.py")),
            ("tiny_voca_ar/arabic_frontend.py", include_str!("../../engine/arabic/tiny_voca_ar/arabic_frontend.py")),
            ("tiny_voca_ar/numbers.py", include_str!("../../engine/arabic/tiny_voca_ar/numbers.py")),
            ("catt_tashkeel/__init__.py", include_str!("../../engine/arabic/catt_tashkeel/__init__.py")),
            ("catt_tashkeel/models.py", include_str!("../../engine/arabic/catt_tashkeel/models.py")),
            ("catt_tashkeel/tokenizer.py", include_str!("../../engine/arabic/catt_tashkeel/tokenizer.py")),
            ("catt_tashkeel/utils.py", include_str!("../../engine/arabic/catt_tashkeel/utils.py")),
            ("catt_tashkeel/bw2ar.py", include_str!("../../engine/arabic/catt_tashkeel/bw2ar.py")),
        ] {
            let path = frontend.join(name);
            fs::create_dir_all(path.parent().unwrap()).map_err(|e| e.to_string())?;
            fs::write(path,content).map_err(|e| e.to_string())?;
        }
    }
    let mut input = data.clone();
    input["frontend"] = json!(frontend);
    input["modelInfo"] = m.clone();
    input["external"] = json!(external.is_some());
    input["folder"] = json!(folder);
    input["runtimeDevice"] = json!(device(engine, data["device"].as_str().unwrap_or("cpu")));
    if data["op"] == "run" && m["kind"] == "asr" {
        input["source"] = json!(track_path(
            Path::new(data["library"].as_str().unwrap()),
            data["source"].as_str().unwrap_or("")
        )?);
    }
    input["device"] = input["runtimeDevice"].clone();
    let r = child(
        Command::new(py)
            .current_dir(root)
            .env("UV_NO_CACHE", "1")
            .env("HF_HUB_OFFLINE", "1")
            .env("HF_HOME", root.join("cache/speech"))
            .env("UV_PYTHON_INSTALL_DIR", root.join("python"))
            .args([
                "-I",
                "-u",
                "-X",
                "utf8",
                "-c",
                include_str!("../../engine/speech.py"),
            ]),
        updates,
        Some(input),
    )?;
    if r.is_null() {
        return Err("No output from speech engine".into());
    }
    Ok(r["result"].clone())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn external_piper_folder_requires_matching_config() {
        let folder=std::env::temp_dir().join(format!("beataura-piper-{}",std::process::id()));
        fs::create_dir_all(&folder).unwrap();
        let model=folder.join("test.onnx");
        fs::write(&model,b"test").unwrap();
        assert!(!compatible(&folder,"piper"));
        fs::write(folder.join("test.onnx.json"),b"{}").unwrap();
        assert!(compatible(&folder,"piper"));
        assert!(!compatible(&folder,"whisper"));
        fs::remove_file(folder.join("test.onnx.json")).unwrap();
        fs::remove_file(model).unwrap();
        fs::remove_dir(folder).unwrap();
    }

    #[test]
    fn speech_catalog_and_worker_fit_windows() {
        let script = include_str!("../../engine/speech.py");
        assert!(script.encode_utf16().count() + script.matches('"').count() + 1024 < 32767);
        let models = catalog();
        for (id, model) in models.as_object().unwrap() {
            assert!(id
                .chars()
                .all(|c| c.is_ascii_alphanumeric() || "-_.".contains(c)));
            let files = model["files"].as_array().unwrap();
            assert!(!files.is_empty());
            for file in files {
                let path = Path::new(file[0].as_str().unwrap());
                assert!(path
                    .components()
                    .all(|c| matches!(c, std::path::Component::Normal(_))));
                assert!(file[1].as_u64().unwrap() > 0);
                assert!(matches!(file[2].as_str().unwrap().len(), 40 | 64));
            }
        }
    }

    #[test]
    #[ignore = "requires the local speech test environment and downloaded weights"]
    fn embedded_speech_worker() {
        let base = Path::new(env!("CARGO_MANIFEST_DIR"))
            .parent()
            .unwrap()
            .join(".speech-test");
        let py = base.join("Scripts/python.exe");
        let updates = Channel::new(|_| Ok(()));
        let mut source = base.join("test.wav");
        for id in ["en_US-lessac-low", "tiny-en-ru-uk", "whisper-tiny"] {
            let data = json!({"modelInfo":catalog()[id],"op":"run","folder":base.join(id),
                "source":source,"library":base,"language":"en","device":"cpu","precision":"int8",
                "beam":3,"task":"transcribe","vad":true,"speed":1,"volume":1,"pause":0.25,
                "text":"The doors will open in five minutes. Please take a seat near the front."});
            let output = child(
                Command::new(&py).current_dir(&base).args([
                    "-I",
                    "-u",
                    "-X",
                    "utf8",
                    "-c",
                    include_str!("../../engine/speech.py"),
                ]),
                &updates,
                Some(data),
            )
            .unwrap();
            let result = &output["result"];
            if let Some(name) = result["track"].as_str() {
                source = base.join(name);
                assert!(source.is_file());
            } else {
                assert!(result["text"].as_str().unwrap().contains("five minutes"));
                assert!(!result["words"].as_array().unwrap().is_empty());
            }
        }
    }
}
