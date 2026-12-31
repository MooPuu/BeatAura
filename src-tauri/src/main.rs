#![windows_subsystem = "windows"]
mod discovery;
mod downloads;
mod maintenance;
mod stats;
mod speech;
mod video;
use serde_json::{json, Value};
use std::{
    fs,
    io::{BufRead, BufReader, Write},
    os::windows::process::CommandExt,
    path::{Path, PathBuf},
    process::{Command, Stdio},
    sync::{
        atomic::{AtomicBool, Ordering},
        Mutex,
    },
};
use tauri::{
    ipc::{Channel, Response},
    Manager,
};

const NO_WINDOW: u32 = 0x08000000;
static PID: Mutex<Option<u32>> = Mutex::new(None);
static CANCELLED: AtomicBool = AtomicBool::new(false);

fn local_dir(app: &tauri::AppHandle) -> PathBuf {
    app.path().app_local_data_dir().unwrap()
}

fn app_dir() -> PathBuf {
    std::env::current_exe()
        .unwrap()
        .parent()
        .unwrap()
        .to_owned()
}

fn data_location(exe: &Path, local: &Path) -> PathBuf {
    let installed = exe.join("installed.txt").is_file();
    let old = exe.join("Muusic Generator");
    let named = if !exe.join("BeatAura").exists() && ["models","library","ready","engine"].iter().any(|n|old.join(n).exists()) {old} else {exe.join("BeatAura")};
    // Keep existing portable installs and explicit folder choices usable.
    if exe.join("data").is_dir()
        && (exe.join("portable.txt").exists()
            || ["env", "models", "library", "ready"]
                .iter()
                .any(|n| exe.join("data").join(n).exists()))
    {
        return exe.join("data");
    }
    if installed {
        return exe.to_owned();
    }
    if !exe.join("portable.txt").exists() && !named.exists() && local.join("ready").is_file() {
        return local.to_owned();
    }
    named
}

fn pointer(app: &tauri::AppHandle) -> PathBuf {
    let exe = app_dir();
    if exe.join("installed.txt").exists()
        || exe.join("portable.txt").exists()
        || exe.join("Muusic Generator").is_dir() || exe.join("BeatAura").is_dir()
    {
        if exe.join("muusic-home.txt").exists(){exe.join("muusic-home.txt")}else{exe.join("beataura-home.txt")}
    } else {
        local_dir(app).join("root.txt")
    }
}

fn root(app: &tauri::AppHandle) -> PathBuf {
    if let Ok(v) = std::env::var("BEATAURA_HOME").or_else(|_|std::env::var("MUUSIC_HOME")) {
        if !v.trim().is_empty() {
            return PathBuf::from(v);
        }
    }
    if let Ok(s) = fs::read_to_string(pointer(app)) {
        let p = PathBuf::from(s.trim());
        if p.is_absolute() {
            return p;
        }
    }
    let exe = app_dir();
    let local = local_dir(app);
    let target = data_location(&exe, &local);
    if target == local || target.join("engine").is_dir() || target.join("env").exists() {
        return target;
    }
    if fs::create_dir_all(target.join("engine")).is_ok() {
        target
    } else {
        local
    }
}

fn engine_dir(r: &Path) -> PathBuf {
    if !r.join("engine").is_dir()
        && (r.join("env/pyvenv.cfg").exists()
            || r.join("ready").exists()
            || r.join("uv.exe").exists())
    {
        r.to_owned()
    } else {
        r.join("engine")
    }
}

fn prepare(r: &Path) -> std::io::Result<()> {
    let engine = engine_dir(r);
    fs::create_dir_all(&engine)?;
    fs::create_dir_all(r.join("models"))?;
    let mut configs = vec![engine.join("env/pyvenv.cfg")];
    if let Ok(entries) = fs::read_dir(engine.join("speech")) {
        for entry in entries.flatten() {
            if entry.file_type().is_ok_and(|ft| ft.is_dir()) {
                configs.push(entry.path().join("pyvenv.cfg"));
            }
        }
    }
    for cfg in configs {
        // Rebind relocated environments only to their matching private Python.
        if let Ok(text) = fs::read_to_string(&cfg) {
            if let Some(old) = text.lines().find_map(|l| l.strip_prefix("home = ")) {
                if let Some(name) = Path::new(old).file_name() {
                    let new = engine.join("python").join(name);
                    if new.join("python.exe").is_file() && new != Path::new(old) {
                        fs::write(cfg, text.replacen(old, &new.to_string_lossy(), 1))?;
                    }
                }
            }
        }
    }
    Ok(())
}

fn config_path(app: &tauri::AppHandle) -> PathBuf {
    root(app).join("config.json")
}
fn config(app: &tauri::AppHandle) -> Value {
    fs::read_to_string(config_path(app))
        .ok()
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or(Value::Null)
}
fn write_config(app: &tauri::AppHandle, v: &Value) -> Result<(), String> {
    let p = config_path(app);
    if let Some(d) = p.parent() {
        fs::create_dir_all(d).map_err(|e| e.to_string())?;
    }
    fs::write(&p, serde_json::to_string_pretty(v).unwrap()).map_err(|e| e.to_string())
}
fn library(app: &tauri::AppHandle) -> PathBuf {
    config(app)["library"]
        .as_str()
        .filter(|s| !s.trim().is_empty())
        .map(PathBuf::from)
        .unwrap_or_else(|| root(app).join("library"))
}

#[tauri::command]
async fn run(
    app: tauri::AppHandle,
    mut data: Value,
    updates: Channel<String>,
) -> Result<Value, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let data_root=root(&app);
        let root = engine_dir(&data_root);
        fs::create_dir_all(&root).map_err(|e| e.to_string())?;
        let active = !matches!(data["action"].as_str(),Some("scan"|"llms"|"diagnose"|"lyrics"|"melody"));
        let _runtime = maintenance::in_use()?;
        if active {
            let _ = fs::remove_file(root.join("stop"));
            CANCELLED.store(false, Ordering::SeqCst);
        }
        if data["library"].is_null() {
            data["library"] = json!(library(&app).display().to_string());
        }
        if data["action"]=="speech" {
            data["library"]=json!(library(&app));
            return speech::execute(&root,&data_root,&data,&updates);
        }
        let env = root.join("env/Scripts/python.exe");
        if data["action"]=="download" && data["localize"]!=true {
            return downloads::download(&data_root,&data,&updates);
        }
        if data["action"]=="scan" && !env.is_file(){
            return Ok(discovery::initial(&data_root,&data));
        }
        if data["action"] == "install" {
            let _ = updates.send("Preparing private Python 3.13 environment".into());
            let status = Command::new("powershell.exe")
                .env("UV_PYTHON_INSTALL_DIR",root.join("python"))
                .env("UV_NO_CACHE","1")
                .env("UV_PYTHON_BIN_DIR",root.join("python/bin"))
                .creation_flags(NO_WINDOW)
                .current_dir(&root)
                .args([
                    "-NoProfile",
                    "-NonInteractive",
                    "-Command",
                    r#"
            $ErrorActionPreference='Stop'
            Invoke-WebRequest -UseBasicParsing https://github.com/astral-sh/uv/releases/download/0.9.18/uv-x86_64-pc-windows-msvc.zip -OutFile uv.zip
            if ((Get-FileHash uv.zip).Hash -ne '28cbe5d30907a774bfe27a517a39b494ec6f7d3816bda8bbf6f9645490449182'){throw 'Installer checksum mismatch'}
            Expand-Archive uv.zip -DestinationPath . -Force
            if (!(Test-Path env/Scripts/python.exe)){ .\uv.exe venv --allow-existing --managed-python --python 3.13 env; exit $LASTEXITCODE }
            "#,
                ])
                .output()
                .map_err(|e| e.to_string())?;
            if !status.status.success() {
                return Err(String::from_utf8_lossy(&status.stderr).to_string());
            }
        }
        if data["action"] == "generate" {
            fs::write(root.join("worker.py"), include_str!("../../engine/worker.py"))
                .map_err(|e| e.to_string())?;
        }
        let embedded = root.join("beataura-worker.py");
        fs::write(&embedded, concat!(include_str!("../../engine/tools.py"), "\n", include_str!("../../engine/run.py")))
            .map_err(|e| e.to_string())?;
        let mut proc = Command::new(if env.exists() {
            env
        } else {
            PathBuf::from("python.exe")
        })
        .args(["-I", "-u", "-X", "utf8"]).arg(&embedded)
        .current_dir(&root)
        .env("MUUSIC_MODELS",data_root.join("models"))
        .env("UV_NO_CACHE","1")
        .env("UV_PYTHON_INSTALL_DIR",root.join("python"))
        .env("HF_HOME",root.join("cache/huggingface"))
        .env("TORCH_HOME",root.join("cache/torch"))
        .creation_flags(NO_WINDOW)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| e.to_string())?;
        if active {*PID.lock().unwrap() = Some(proc.id());}
        writeln!(
            proc.stdin.take().unwrap(),
            "{}\n{}",
            include_str!("../../src/catalog.json")
                .parse::<Value>()
                .unwrap(),
            data
        )
        .map_err(|e| e.to_string())?;
        let mut result = None;
        for line in BufReader::new(proc.stdout.take().unwrap())
            .lines()
            .map_while(Result::ok)
        {
            if let Ok(v) = serde_json::from_str::<Value>(&line) {
                if let Some(s) = v.as_str() {
                    let _ = updates.send(s.into());
                } else {
                    result = Some(v);
                }
            }
        }
        let out = proc.wait_with_output().map_err(|e| e.to_string())?;
        if active {*PID.lock().unwrap() = None;}
        if active && CANCELLED.load(Ordering::SeqCst) {
            return Err("Cancelled".into());
        }
        let v = result.ok_or_else(|| String::from_utf8_lossy(&out.stderr).to_string())?;
        if let Some(e) = v["error"].as_str() {
            return Err(e.to_string());
        }
        if data["action"]=="generate" {
            if let Some(name)=v["result"].as_str(){
                if let Ok(path)=track_path(&library(&app),name){
                    if let Some(obj)=data.as_object_mut(){
                        for k in ["action","known","folders","library"] {obj.remove(k);}
                    }
                    if let Ok(mut file)=fs::File::create_new(recipe(&path)){
                        let _=serde_json::to_writer(&mut file,&json!({"beataura":1,"draft":data}));
                    }
                }
            }
        }
        Ok(v["result"].clone())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
fn stop(app: tauri::AppHandle) {
    let _ = fs::write(engine_dir(&root(&app)).join("stop"), "");
    CANCELLED.store(true, Ordering::SeqCst);
    let pid = *PID.lock().unwrap();
    if let Some(pid) = pid {
        let _ = Command::new("taskkill")
            .args(["/PID", &pid.to_string(), "/T", "/F"])
            .creation_flags(NO_WINDOW)
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .status();
    }
}

#[tauri::command]
fn paths(app: tauri::AppHandle) -> Value {
    let r = root(&app);
    let exe = app_dir();
    let e = engine_dir(&r);
    let mut locations = vec![
        ("Application", exe.clone()),
        ("Models", r.join("models")),
        ("Engine and tools", e.clone()),
        ("Preferences", r.join("profile")),
        ("Inference code", e.join(maintenance::CORE)),
        ("Python", e.join("python")),
        ("Python environment", e.join("env")),
        ("Dependencies", e.join("env/Lib/site-packages")),
        ("Runtime cache", e.join("cache")),
    ];
    for (title, category) in [
        ("Checkpoints", "checkpoints"),
        ("Diffusion models", "diffusion_models"),
        ("Text encoders", "text_encoders"),
        ("Audio decoders", "vae"),
        ("Stem separation", "separation"),
    ] {
        locations.push((title, r.join("models").join(category)));
    }
    json!({"root":r,"library":library(&app),"portable":r==exe.join("BeatAura")||r==exe.join("Muusic Generator")||r==exe.join("data"),
        "installed":r==exe,"locations":locations.into_iter().filter(|(_,p)|p.is_dir()).collect::<Vec<_>>()})
}

#[tauri::command]
fn set_library(app: tauri::AppHandle, path: String) -> Result<Value, String> {
    let p = PathBuf::from(path.trim());
    if !p.is_absolute() {
        return Err("Choose an absolute folder path".into());
    }
    fs::create_dir_all(&p).map_err(|e| format!("Cannot create folder: {e}"))?;
    let probe = p.join(".muusic-write-test");
    fs::write(&probe, "").map_err(|e| format!("Folder is not writable: {e}"))?;
    let _ = fs::remove_file(&probe);
    let r = root(&app);
    let canon = fs::canonicalize(&p).unwrap_or(p.clone());
    for path in [r.join("models"), engine_dir(&r).join("env")] {
        let forbidden = fs::canonicalize(&path).unwrap_or(path);
        if canon == forbidden || canon.starts_with(&forbidden) {
            return Err("Choose a folder outside the models and runtime directories".into());
        }
    }
    let mut c = config(&app);
    if !c.is_object() {
        c = json!({});
    }
    c["library"] = json!(canon.display().to_string());
    write_config(&app, &c)?;
    Ok(json!({ "library": canon.display().to_string() }))
}

#[tauri::command]
fn move_tracks(from: String, to: String) -> Result<u32, String> {
    let to = PathBuf::from(to);
    fs::create_dir_all(&to).map_err(|e| e.to_string())?;
    let mut moved = 0;
    if let Ok(entries) = fs::read_dir(&from) {
        for f in entries.flatten() {
            let p = f.path();
            if audio(&p) {
                let dest = to.join(f.file_name());
                if !dest.exists() {
                    fs::copy(&p, &dest).map_err(|e| e.to_string())?;
                    moved += 1;
                }
            }
        }
    }
    Ok(moved)
}

fn copy_dir(src: &Path, dst: &Path) -> std::io::Result<()> {
    fs::create_dir_all(dst)?;
    for entry in fs::read_dir(src)? {
        let entry = entry?;
        let name = entry.file_name();
        if name == "stop"
            || name == "worker.py"
            || name == "EBWebView"
            || name == "profile"
            || name == "muusic-home.txt" || name == "beataura-home.txt"
            || (src == app_dir()
                && !matches!(
                    name.to_str(),
                    Some("engine" | "models" | "library" | "config.json")
                ))
        {
            continue;
        }
        let target = dst.join(&name);
        if entry.file_type()?.is_dir() {
            copy_dir(&entry.path(), &target)?;
        } else {
            fs::copy(entry.path(), target)?;
        }
    }
    Ok(())
}

#[tauri::command]
async fn move_data(app: tauri::AppHandle, path: String) -> Result<Value, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let target = PathBuf::from(path.trim());
        let _runtime = maintenance::in_use()?;
        if !target.is_absolute() {
            return Err("Choose an absolute folder path".into());
        }
        let src = root(&app);
        fs::create_dir_all(&target).map_err(|e| e.to_string())?;
        let canon = fs::canonicalize(&target).unwrap_or(target.clone());
        let src_canon = fs::canonicalize(&src).unwrap_or(src.clone());
        if canon == src_canon || canon.starts_with(&src_canon) || src_canon.starts_with(&canon) {
            return Err("Choose a folder that is not inside the current data folder".into());
        }
        if fs::read_dir(&canon)
            .map_err(|e| e.to_string())?
            .next()
            .is_some()
        {
            return Err("Select a new empty folder to protect existing files".into());
        }
        copy_dir(&src, &canon).map_err(|e| format!("Copy failed: {e}"))?;
        prepare(&target).map_err(|e| e.to_string())?;
        fs::write(pointer(&app), target.display().to_string()).map_err(|e| e.to_string())?;
        Ok(json!({ "root": canon.display().to_string() }))
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
fn reveal_track(app: tauri::AppHandle, name: String) -> Result<(), String> {
    let path = track_path(&library(&app), &name)?;
    if !path.exists() {
        return Err("Track no longer exists".into());
    }
    Command::new("explorer.exe")
        .arg("/select,")
        .arg(&path)
        .creation_flags(NO_WINDOW)
        .spawn()
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn open_folder(path: String) -> Result<(), String> {
    let p = PathBuf::from(path);
    let dir = if p.is_dir() {
        p
    } else {
        p.parent().map(Path::to_path_buf).unwrap_or(p)
    };
    if !dir.exists() {
        return Err("Folder does not exist".into());
    }
    Command::new("explorer.exe")
        .arg(dir)
        .creation_flags(NO_WINDOW)
        .spawn()
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
async fn choose_model_weight() -> Result<Option<Value>, String> {
    let Some(file)=rfd::AsyncFileDialog::new().add_filter("Model weights",&["safetensors"]).pick_file().await else { return Ok(None) };
    let path=file.path();
    let meta=fs::metadata(path).map_err(|e|e.to_string())?;
    let name=path.file_name().and_then(|n|n.to_str()).ok_or("Invalid filename")?;
    if !name.to_ascii_lowercase().ends_with(".safetensors") || !discovery::valid(path,meta.len()) { return Err("Choose a complete safetensors file.".into()); }
    Ok(Some(json!({"name":name,"path":path,"size":meta.len()})))
}

#[tauri::command]
async fn folder() -> Option<String> {
    rfd::AsyncFileDialog::new()
        .pick_folder()
        .await
        .map(|f| f.path().display().to_string())
}

fn track_path(base: &Path, name: &str) -> Result<PathBuf, String> {
    let path = base.join(name);
    if name.is_empty()
        || path.parent() != Some(base)
        || !audio(&path)
        || name.contains([':', '/', '\\'])
    {
        return Err("Invalid track".into());
    }
    Ok(path)
}

fn safe_name(s: &str) -> String {
    s.chars()
        .filter(|c| {
            !matches!(c, '<' | '>' | ':' | '"' | '/' | '\\' | '|' | '?' | '*') && !c.is_control()
        })
        .collect::<String>()
        .trim()
        .trim_end_matches('.')
        .to_string()
}

fn recipe(path:&Path)->PathBuf {
    let mut p=path.as_os_str().to_owned();
    p.push(".beataura.json");
    p.into()
}
fn read_recipe(path:&Path)->Option<Value>{
    let p=recipe(path);
    let m=fs::symlink_metadata(&p).ok()?;
    if !m.is_file() || m.len()>512*1024{return None}
    let mut data:Value=serde_json::from_slice(&fs::read(p).ok()?).ok()?;
    (data["beataura"]==1 && data["draft"].is_object()).then(||data["draft"].take())
}
#[tauri::command]
fn library_info(app: tauri::AppHandle) -> Vec<Value> {
    let Ok(entries) = fs::read_dir(library(&app)) else {
        return vec![];
    };
    let mut files: Vec<_> = entries.flatten().filter(|f| audio(&f.path())).collect();
    files.sort_by_key(|f| std::cmp::Reverse(f.metadata().and_then(|m| m.modified()).ok()));
    files
        .iter()
        .map(|f| {
            let m = f.metadata().ok();
            json!({
                "recipe":read_recipe(&f.path()),
                "name": f.file_name().to_string_lossy(),
                "size": m.as_ref().map(|m| m.len()).unwrap_or(0),
                "modified": m
                    .and_then(|m| m.modified().ok())
                    .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                    .map(|d| d.as_millis() as u64)
                    .unwrap_or(0),
                "ext": f
                    .path()
                    .extension()
                    .map(|e| e.to_string_lossy().to_lowercase())
                    .unwrap_or_default(),
            })
        })
        .collect()
}

#[tauri::command]
fn rename_track(app: tauri::AppHandle, name: String, new_name: String) -> Result<String, String> {
    let base = library(&app);
    let src = track_path(&base, &name)?;
    if !src.exists() {
        return Err("Track no longer exists".into());
    }
    let ext = src
        .extension()
        .map(|e| e.to_string_lossy().to_lowercase())
        .unwrap_or_default();
    let mut stem = safe_name(&new_name);
    if let Some((head, tail)) = stem.rsplit_once('.') {
        if matches!(
            tail.to_ascii_lowercase().as_str(),
            "flac" | "mp3" | "wav" | "ogg" | "opus" | "m4a"
        ) {
            stem = head.trim_end_matches('.').to_string();
        }
    }
    let stem: String = stem.chars().take(80).collect();
    if stem.is_empty() {
        return Err("Enter a file name".into());
    }
    let new_file = format!("{stem}.{ext}");
    if new_file == name {
        return Ok(name);
    }
    let dest = base.join(&new_file);
    if dest.exists() && new_file.to_lowercase() != name.to_lowercase() {
        return Err("A track with that name already exists".into());
    }
    fs::rename(&src, &dest).map_err(|e| e.to_string())?;
    if read_recipe(&src).is_some() && !recipe(&dest).exists(){let _=fs::rename(recipe(&src),recipe(&dest));}
    Ok(new_file)
}

#[tauri::command]
fn delete_track(app: tauri::AppHandle, name: String) -> Result<(), String> {
    let base = library(&app);
    let path = track_path(&base, &name)?;
    if !path.exists() {
        return Err("Track no longer exists".into());
    }
    fs::remove_file(&path).map_err(|e| e.to_string())?;
    if read_recipe(&path).is_some(){let _=fs::remove_file(recipe(&path));}
    Ok(())
}

fn dir_size(path: &Path) -> u64 {
    use std::os::windows::fs::MetadataExt;
    if !fs::symlink_metadata(path).is_ok_and(|m| m.file_attributes() & 0x400 == 0) {
        return 0;
    }
    let Ok(entries) = fs::read_dir(path) else {
        return 0;
    };
    let mut total = 0;
    for e in entries.flatten() {
        let Ok(ft) = e.file_type() else { continue };
        if ft.is_dir() {
            total += dir_size(&e.path());
        } else if ft.is_file() {
            total += e.metadata().map(|m| m.len()).unwrap_or(0);
        }
    }
    total
}

#[tauri::command]
async fn storage(app: tauri::AppHandle) -> Result<Value, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let root = root(&app);
        let lib = library(&app);
        let mut runtime = 0u64;
        let mut logs = 0u64;
        let mut total_root = 0u64;
        if let Ok(entries) = fs::read_dir(&root) {
            for e in entries.flatten() {
                let name = e.file_name().to_string_lossy().to_string();
                let p = e.path();
                let Ok(ft) = e.file_type() else { continue };
                if ft.is_dir() {
                    let s = dir_size(&p);
                    total_root += s;
                    if name == "engine" {
                        let log_size: u64 = ["engine.log", "setup.log", "stems.log"]
                            .iter()
                            .filter_map(|n| fs::metadata(p.join(n)).ok().map(|m| m.len()))
                            .sum();
                        logs += log_size;
                        runtime += s.saturating_sub(log_size);
                    } else if name == "env" || name == "speech" || name == "python" || name.starts_with("ComfyUI-") {
                        runtime += s;
                    }
                } else if ft.is_file() {
                    let s = e.metadata().map(|m| m.len()).unwrap_or(0);
                    total_root += s;
                    if name.ends_with(".log") {
                        logs += s;
                    }
                }
            }
        }
        let models = dir_size(&root.join("models"));
        let lib_size: u64 = fs::read_dir(&lib)
            .into_iter()
            .flatten()
            .flatten()
            .filter(|e| audio(&e.path()) && e.file_type().is_ok_and(|t| t.is_file()))
            .filter_map(|e| e.metadata().ok().map(|m| m.len()))
            .sum();
        let inside = lib.starts_with(&root);
        let exe = std::env::current_exe().ok();
        let binary = exe
            .as_ref()
            .and_then(|p| fs::metadata(p).ok())
            .map_or(0, |m| m.len());
        let total = total_root
            + if inside { 0 } else { lib_size }
            + if exe.is_some_and(|p| p.starts_with(&root)) {
                0
            } else {
                binary
            };
        let counted = runtime
            + models
            + logs
            + if inside { lib_size } else { 0 }
            + if root == app_dir() { binary } else { 0 };
        Ok(json!({
            "runtime": runtime,"cache":dir_size(&engine_dir(&root).join("cache")),
            "models": models,
            "library": lib_size,
            "logs": logs,
            "binary": binary,
            "managed": maintenance::inventory(&root),
            "other": total_root.saturating_sub(counted),
            "total": total,
        }))
    })
    .await
    .map_err(|e| e.to_string())?
}

fn log_path(app: &tauri::AppHandle, which: &str) -> Result<PathBuf, String> {
    match which {
        "setup" => Ok(engine_dir(&root(app)).join("setup.log")),
        "engine" => Ok(engine_dir(&root(app)).join("engine.log")),
        _ => Err("Unknown log".into()),
    }
}

#[tauri::command]
fn read_log(app: tauri::AppHandle, which: String) -> Result<String, String> {
    let p = log_path(&app, &which)?;
    let bytes = fs::read(&p).map_err(|_| "No log recorded yet.".to_string())?;
    let text = String::from_utf8_lossy(&bytes).to_string();
    let count = text.chars().count();
    if count > 8000 {
        Ok(format!(
            "…{}",
            text.chars().skip(count - 8000).collect::<String>()
        ))
    } else {
        Ok(text)
    }
}

#[tauri::command]
fn clear_logs(app: tauri::AppHandle) -> Result<(), String> {
    for which in ["setup", "engine"] {
        if let Ok(p) = log_path(&app, which) {
            let _ = fs::remove_file(p);
        }
    }
    Ok(())
}

#[tauri::command]
async fn export_library(
    app: tauri::AppHandle,
    names: Option<Vec<String>>,
) -> Result<Value, String> {
    let base = library(&app);
    let Some(f) = rfd::AsyncFileDialog::new()
        .set_file_name("BeatAura-library.zip")
        .add_filter("Zip archive", &["zip"])
        .save_file()
        .await
    else {
        return Ok(json!({ "cancelled": true }));
    };
    let mut dest = f.path().to_path_buf();
    if dest
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| !e.eq_ignore_ascii_case("zip"))
        .unwrap_or(true)
    {
        dest.set_extension("zip");
    }
    let files: Vec<PathBuf> = match names {
        Some(list) => list
            .iter()
            .filter_map(|n| track_path(&base, n).ok())
            .filter(|p| p.exists())
            .collect(),
        None => fs::read_dir(&base)
            .map(|it| {
                it.flatten()
                    .map(|e| e.path())
                    .filter(|p| audio(p))
                    .collect()
            })
            .unwrap_or_default(),
    };
    if files.is_empty() {
        return Err("No tracks to export".into());
    }
    let tmp = dest.with_file_name(format!(
        "BeatAura-{}.zip",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    ));
    let list = files
        .iter()
        .map(|p| format!("'{}'", p.display().to_string().replace('\'', "''")))
        .collect::<Vec<_>>()
        .join(",");
    let script = format!(
        "$ErrorActionPreference='Stop'; Compress-Archive -LiteralPath @({list}) -DestinationPath '{dest}'",
        dest = tmp.display().to_string().replace('\'', "''")
    );
    let out = Command::new("powershell.exe")
        .args(["-NoProfile", "-NonInteractive", "-Command", &script])
        .creation_flags(NO_WINDOW)
        .output()
        .map_err(|e| e.to_string())?;
    if !out.status.success() || !tmp.is_file() {
        let _ = fs::remove_file(&tmp);
        return Err(String::from_utf8_lossy(&out.stderr).trim().to_string());
    }
    fs::rename(&tmp, &dest).map_err(|e| e.to_string())?;
    Ok(json!({ "path": dest.display().to_string(), "count": files.len() }))
}

#[tauri::command]
fn import_paths(app: tauri::AppHandle, paths: Vec<String>) -> Result<Value, String> {
    let base = library(&app);
    fs::create_dir_all(&base).map_err(|e| e.to_string())?;
    let (mut imported, mut skipped, mut rejected) = (0usize, 0usize, 0usize);
    let mut first=None;
    for raw in paths {
        let src = PathBuf::from(&raw);
        let candidates: Vec<PathBuf> = if src.is_dir() {
            fs::read_dir(&src)
                .map(|it| it.flatten().map(|e| e.path()).collect())
                .unwrap_or_default()
        } else {
            vec![src]
        };
        for p in candidates {
            if !p.is_file() || !audio(&p) {
                rejected += 1;
                continue;
            }
            let Some(name) = p.file_name() else {
                rejected += 1;
                continue;
            };
            let dest = base.join(name);
            if dest.exists() {
                skipped += 1;
                continue;
            }
            match fs::copy(&p, &dest) {
                Ok(_) => {imported+=1; first.get_or_insert(name.to_string_lossy().to_string());},
                Err(_) => rejected += 1,
            }
        }
    }
    Ok(json!({ "first":first,"imported": imported, "skipped": skipped, "rejected": rejected }))
}

#[tauri::command]
fn tracks(app: tauri::AppHandle) -> Vec<String> {
    let Ok(entries) = fs::read_dir(library(&app)) else {
        return vec![];
    };
    let mut files: Vec<_> = entries.flatten().filter(|f| audio(&f.path())).collect();
    files.sort_by_key(|f| std::cmp::Reverse(f.metadata().and_then(|m| m.modified()).ok()));
    files
        .iter()
        .map(|f| f.file_name().to_string_lossy().to_string())
        .collect()
}
fn audio(p: &std::path::Path) -> bool {
    matches!(
        p.extension()
            .unwrap_or_default()
            .to_ascii_lowercase()
            .to_str(),
        Some("flac" | "mp3" | "wav" | "ogg" | "opus" | "m4a")
    )
}
#[tauri::command]
async fn design_image() -> Result<Response, String> {
    let Some(file) = rfd::AsyncFileDialog::new()
        .add_filter("Image", &["png", "jpg", "jpeg", "webp"])
        .pick_file()
        .await
    else {
        return Ok(Response::new(Vec::<u8>::new()));
    };
    let size = file.path().metadata().map_err(|e| e.to_string())?.len();
    if size == 0 || size > 32 * 1024 * 1024 {
        return Err("Choose a non-empty image up to 32 MB".into());
    }
    fs::read(file.path())
        .map(Response::new)
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn sound(app: tauri::AppHandle, name: String, save: bool) -> Result<Response, String> {
    let base = library(&app);
    fs::create_dir_all(&base).map_err(|e| e.to_string())?;
    let mut path = base.join(&name);
    if name.is_empty() {
        let Some(f) = rfd::AsyncFileDialog::new()
            .add_filter("Audio", &["wav", "flac", "mp3", "ogg", "opus", "m4a"])
            .pick_file()
            .await
        else {
            return Err("Import cancelled".into());
        };
        if !audio(f.path()) {
            return Err("Unsupported file".into());
        }
        path = base.join(f.file_name());
        if path.exists() && path.canonicalize().ok() == f.path().canonicalize().ok() {
            return Ok(Response::new(
                path.file_name()
                    .unwrap()
                    .to_string_lossy()
                    .as_bytes()
                    .to_vec(),
            ));
        }
        let mut index = 2;
        while path.exists() {
            path = base.join(format!(
                "{} ({index}).{}",
                f.path().file_stem().unwrap().to_string_lossy(),
                f.path().extension().unwrap().to_string_lossy()
            ));
            index += 1;
        }
        fs::copy(f.path(), &path).map_err(|e| e.to_string())?;
        return Ok(Response::new(
            path.file_name()
                .unwrap()
                .to_string_lossy()
                .as_bytes()
                .to_vec(),
        ));
    }
    if path.parent() != Some(&base) || !audio(&path) || name.contains([':', '/', '\\']) {
        return Err("Invalid track".into());
    }
    if save {
        if let Some(f) = rfd::AsyncFileDialog::new()
            .set_file_name(name)
            .save_file()
            .await
        {
            if f.path() != path {
                fs::copy(path, f.path()).map_err(|e| e.to_string())?;
            }
        }
        return Ok(Response::new(Vec::<u8>::new()));
    }
    fs::read(path).map(Response::new).map_err(|e| e.to_string())
}
#[tauri::command]
async fn project(data: Option<Value>) -> Result<Value, String> {
    let dialog = rfd::AsyncFileDialog::new().add_filter("BeatAura project", &["beataura", "muusic"]);
    if let Some(value) = data {
        if let Some(f) = dialog.set_file_name("Project.beataura").save_file().await {
            fs::write(f.path(), value.to_string()).map_err(|e| e.to_string())?;
            return Ok(json!(true));
        }
    } else if let Some(f) = dialog.pick_file().await {
        if fs::metadata(f.path()).map_err(|e| e.to_string())?.len() > 8 * 1024 * 1024 {
            return Err("Project exceeds 8 MB".into());
        }
        let bytes = fs::read(f.path()).map_err(|e| e.to_string())?;
        return serde_json::from_slice(&bytes).map_err(|e| e.to_string());
    }
    Ok(Value::Null)
}
fn main() {
    // Isolate new portable and per-user profiles without changing an existing
    // unmarked installation's WebView preferences or a test harness override.
    let exe = app_dir();
    if std::env::var_os("WEBVIEW2_USER_DATA_FOLDER").is_none()
        && (exe.join("portable.txt").exists() || exe.join("installed.txt").exists())
        && !exe.join("data").is_dir()
    {
        let base = if exe.join("installed.txt").exists() {
            exe
        } else {
            if exe.join("Muusic Generator/profile").exists() && !exe.join("BeatAura/profile").exists(){exe.join("Muusic Generator")}else{exe.join("BeatAura")}
        };
        let profile = base.join("profile");
        if fs::create_dir_all(&profile).is_ok() {
            std::env::set_var("WEBVIEW2_USER_DATA_FOLDER", profile);
        }
    }
    tauri::Builder::default()
        .setup(|a| {
            fs::create_dir_all(local_dir(a.handle()))?;
            prepare(&root(a.handle()))?;
            fs::create_dir_all(library(a.handle()))?;
            Ok(())
        })
        .on_window_event(|w, e| {
            if matches!(e, tauri::WindowEvent::Destroyed) {
                let _ = video::video_finish(false);
                stop(w.app_handle().clone())
            }
        })
        .invoke_handler(tauri::generate_handler![
            speech::speech_status,speech::save_speech,choose_model_weight,
            run,
            project,
            video::video_start,
            video::video_chunk,
            video::video_thumbnail,
            video::video_finish,
            folder,
            tracks,
            library_info,
            rename_track,
            delete_track,
            storage,
            stats::usage_stats,
            stats::hardware,
            discovery::search_drives,
            discovery::stop_search,
            maintenance::delete_models,
            read_log,
            clear_logs,
            maintenance::clean_runtime,
            export_library,
            import_paths,
            sound,
            design_image,
            stop,
            paths,
            set_library,
            move_tracks,
            move_data,
            open_folder,
            reveal_track
        ])
        .run(tauri::generate_context!())
        .unwrap();
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn app_layouts() {
        let tmp = std::env::temp_dir().join(format!("muusic-layout-{}", std::process::id()));
        fs::create_dir(&tmp).unwrap();
        let legacy = tmp.join("legacy");
        let portable = tmp.join("BeatAura");
        assert_eq!(data_location(&tmp, &legacy), portable);
        fs::write(tmp.join("installed.txt"), "").unwrap();
        assert_eq!(data_location(&tmp, &legacy), tmp);
        prepare(&tmp).unwrap();
        assert_eq!(engine_dir(&tmp), tmp.join("engine"));
        for name in ["engine", "models"] {
            fs::remove_dir(tmp.join(name)).unwrap()
        }
        fs::remove_file(tmp.join("installed.txt")).unwrap();
        fs::write(tmp.join("portable.txt"), "").unwrap();
        fs::create_dir(tmp.join("data")).unwrap();
        assert_eq!(data_location(&tmp, &legacy), tmp.join("data"));
        fs::remove_dir(tmp.join("data")).unwrap();
        fs::remove_file(tmp.join("portable.txt")).unwrap();
        fs::remove_dir(tmp).unwrap();
    }
    #[test]
    fn track_names_stay_inside_library() {
        let dir = Path::new("library");
        assert!(track_path(dir, "Take 7.FLAC").is_ok());
        for name in [
            "..\\outside.mp3",
            "nested/track.wav",
            "a.txt",
            "C:track.mp3",
        ] {
            assert!(track_path(dir, name).is_err());
        }
    }
    #[test]
    fn embedded_worker_contains_both_modules() {
        let src = concat!(
            include_str!("../../engine/tools.py"),
            "\n",
            include_str!("../../engine/run.py")
        );
        assert!(src.contains("def generate()"));
        assert!(src.contains("def local_llm("));
    }
}
