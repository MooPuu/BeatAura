use std::{
    fs, io,
    os::windows::fs::MetadataExt,
    path::{Path, PathBuf},
    sync::{RwLock, RwLockReadGuard},
};

static RUNTIME: RwLock<()> = RwLock::new(());
pub fn in_use() -> Result<RwLockReadGuard<'static, ()>, String> {
    RUNTIME
        .try_read()
        .map_err(|_| "Wait for cleanup to finish".into())
}

pub const CORE: &str = "ComfyUI-2fc215745ef863d513117bf581df75c3a3053106";
const LINK: u32 = 0x400;

#[derive(Default)]
struct Plan {
    files: Vec<(PathBuf, u64)>,
    dirs: Vec<PathBuf>,
}

impl Plan {
    // Walk only the two private runtime trees. Never follow Windows junctions,
    // recursively delete directories or sweep the user's model search paths.
    fn collect(&mut self, path: &Path, remove: bool, protected: &[PathBuf]) -> io::Result<()> {
        if protected.iter().any(|p| p == path) {
            return Ok(());
        }
        let meta = fs::symlink_metadata(path)?;
        if meta.file_attributes() & LINK != 0 {
            return Ok(());
        }
        if meta.is_dir() {
            for item in fs::read_dir(path)? {
                self.collect(&item?.path(), remove, protected)?;
            }
            if remove || path.file_name() == Some("__pycache__".as_ref()) {
                self.dirs.push(path.to_owned())
            }
        } else if meta.is_file() {
            let ext = path
                .extension()
                .unwrap_or_default()
                .to_string_lossy()
                .to_ascii_lowercase();
            if matches!(
                ext.as_str(),
                "safetensors"
                    | "ckpt"
                    | "pt"
                    | "pth"
                    | "onnx"
                    | "gguf"
                    | "ggml"
                    | "part"
                    | "incomplete"
                    | "bin"
                    | "pkl"
                    | "sft"
                    | "weights"
                    | "h5"
                    | "muusic" | "beataura"
                    | "flac"
                    | "wav"
                    | "mp3"
                    | "opus"
                    | "ogg"
                    | "m4a"
                    | "mp4"
                    | "webm"
            ) {
                return Ok(());
            }
            let bytecode = path.parent().and_then(Path::file_name) == Some("__pycache__".as_ref())
                && ext == "pyc";
            if remove || bytecode {
                self.files.push((path.to_owned(), meta.len()))
            }
        }
        Ok(())
    }
}

fn clean(root: &Path, remove: bool, keep: &[PathBuf]) -> io::Result<u64> {
    let root = fs::canonicalize(root)?;
    let mut plan = Plan::default();
    let core = root.join(CORE);
    let mut protected: Vec<_> = keep
        .iter()
        .filter_map(|p| fs::canonicalize(p).ok())
        .collect();
    for dir in ["models", "input", "output", "user", "custom_nodes"] {
        protected.push(core.join(dir));
    }
    for name in [
        "uv.zip",
        "engine.zip",
        "ready",
        "worker.py",
        "beataura-worker.py",
        "uv.exe",
        "uvx.exe",
        "uvw.exe",
    ] {
        if !remove && !name.ends_with(".zip") {
            continue;
        }
        let p = root.join(name);
        if p.is_file() {
            plan.collect(&p, true, &protected)?
        }
    }
    for (dir, marker) in [(root.join("env"), "pyvenv.cfg"), (core, "nodes.py")] {
        if !dir.try_exists()? {
            continue;
        }
        if fs::symlink_metadata(&dir)?.file_attributes() & LINK != 0 || protected.contains(&dir) {
            if remove {
                return Err(io::Error::other("The runtime is linked or used as a storage folder. No engine files were removed."));
            }
            continue;
        }
        if !dir.join(marker).is_file() {
            // Already removed, possibly with protected files left in place.
            if remove && root.join("ready").exists() {
                return Err(io::Error::other(
                    "Unrecognized runtime folder. No engine files were removed.",
                ));
            }
            continue;
        }
        plan.collect(&dir, remove, &protected)?;
    }
    let speech = root.join("speech");
    if speech.is_dir() && fs::symlink_metadata(&speech)?.file_attributes() & LINK == 0 {
        for name in ["whisper-cpu", "piper-cpu", "tiny-cpu", "voca-cpu", "nabra-cpu", "qasr-cpu", "qasr-cuda", "qtts-cpu", "qtts-cuda", "cohere-cpu", "cohere-cuda"] {
            let dir = speech.join(name);
            if dir.join("pyvenv.cfg").is_file() {
                plan.collect(&dir, remove, &protected)?;
            }
        }
    }
    let python = root.join("python");
    if remove
        && python.is_dir()
        && fs::read_dir(&python)?.flatten().any(|e| {
            e.file_name().to_string_lossy().starts_with("cpython-")
                && e.path().join("python.exe").is_file()
        })
    {
        plan.collect(&python, true, &protected)?;
    }
    // Keep ownership markers until the other files are gone, so a locked
    // dependency can be retried without losing the folder identity.
    plan.files.sort_by_key(|(p, _)| {
        matches!(
            p.file_name().and_then(|n| n.to_str()),
            Some("pyvenv.cfg" | "nodes.py")
        )
    });
    let mut freed = 0;
    for (file, size) in plan.files {
        fs::remove_file(file)?;
        freed += size;
    }
    for dir in plan.dirs {
        match fs::remove_dir(dir) {
            Err(e) if e.kind() != io::ErrorKind::DirectoryNotEmpty => return Err(e),
            _ => {}
        }
    }
    Ok(freed)
}

#[tauri::command]
pub async fn clean_runtime(
    app: tauri::AppHandle,
    remove: bool,
    mut folders: Vec<PathBuf>,
) -> Result<u64, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let _guard = RUNTIME
            .try_write()
            .map_err(|_| "Wait for current jobs to finish".to_string())?;
        folders.push(super::library(&app));
        folders.push(super::root(&app).join("models"));
        clean(&super::engine_dir(&super::root(&app)), remove, &folders).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn cache_and_runtime_cleanup_preserve_assets() {
        let tmp = std::env::temp_dir().join(format!(
            "muusic-cleanup-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        fs::create_dir(&tmp).unwrap();
        let fixtures = [
            "ready",
            "uv.zip",
            "engine.zip",
            "uv.exe",
            "env/pyvenv.cfg",
            "env/Lib/torch.dll",
            "env/Lib/__pycache__/test.pyc",
            "env/linked-models/settings.json",
            "worker.py",
            "beataura-worker.py",
            "models/x.safetensors",
            "library/take.wav",
            "env/test.onnx",
            "config.json",
        ];
        let mut files: Vec<_> = fixtures.iter().map(|name| tmp.join(name)).collect();
        files.extend(
            [
                "nodes.py",
                "models/a.safetensors",
                "models/config.json",
                "weights.safetensors",
            ]
            .map(|n| tmp.join(CORE).join(n)),
        );
        for p in &files {
            fs::create_dir_all(p.parent().unwrap()).unwrap();
            fs::write(p, b"x").unwrap();
        }
        let keep = [tmp.join("env/linked-models")];
        assert_eq!(clean(&tmp, false, &keep).unwrap(), 3);
        for (i, p) in files.iter().enumerate() {
            assert_eq!(p.exists(), !matches!(i, 1 | 2 | 6))
        }
        assert_eq!(clean(&tmp, true, &keep).unwrap(), 7);
        assert_eq!(clean(&tmp, true, &keep).unwrap(), 0);
        for (i, p) in files.iter().enumerate() {
            assert_eq!(p.exists(), matches!(i,7|10..=13|15..=17), "{}", p.display())
        }
        for p in &files {
            if p.exists() {
                fs::remove_file(p).unwrap()
            }
        }
        for dir in ["env/linked-models", "env", "models", "library"] {
            fs::remove_dir(tmp.join(dir)).unwrap()
        }
        fs::remove_dir(tmp.join(CORE).join("models")).unwrap();
        fs::remove_dir(tmp.join(CORE)).unwrap();
        fs::remove_dir(tmp).unwrap();
    }
}

// Only catalog keys cross the IPC boundary. Derive the same destinations as
// the downloader, independently of the scanner's external search results.
fn managed(root: &Path) -> std::collections::BTreeMap<String, (PathBuf, u64)> {
    let mut found = std::collections::BTreeMap::new();
    let catalog: serde_json::Map<String, serde_json::Value> =
        serde_json::from_str(include_str!("../../src/catalog.json")).unwrap();
    let models = root.join("models");
    for (name, spec) in catalog {
        let folder = models.join(spec["category"].as_str().unwrap());
        let path = folder.join(&name);
        if [root, &models, &folder].iter().any(|p| {
            !fs::symlink_metadata(p).is_ok_and(|m| m.is_dir() && m.file_attributes() & LINK == 0)
        }) {
            continue;
        }
        if let Ok(m) = fs::symlink_metadata(&path) {
            if m.is_file() && m.file_attributes() & LINK == 0 {
                found.insert(name, (path, m.len()));
            }
        }
    }
    found
}

pub fn inventory(root: &Path) -> serde_json::Value {
    serde_json::Value::Object(
        managed(root)
            .into_iter()
            .map(|(name, (path, size))| (name, serde_json::json!({"path":path,"size":size})))
            .collect(),
    )
}

fn remove_selected(root: &Path, names: Vec<String>) -> Result<u64, String> {
    let mut all = managed(root);
    if names.is_empty() {
        return Err("Select at least one model file".into());
    }
    let files = names
        .into_iter()
        .map(|n| {
            all.remove(&n).ok_or_else(|| {
                "Only files in BeatAura’s own model folder can be deleted. Refresh and try again."
                    .to_string()
            })
        })
        .collect::<Result<Vec<_>, _>>()?;
    let mut total = 0;
    for (path, size) in files {
        fs::remove_file(&path).map_err(|e| format!("Could not delete {}. {e}", path.display()))?;
        total += size;
    }
    Ok(total)
}

#[tauri::command]
pub async fn delete_models(app: tauri::AppHandle, names: Vec<String>) -> Result<u64, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let _guard = RUNTIME
            .try_write()
            .map_err(|_| "Wait for current jobs to finish".to_string())?;
        remove_selected(&super::root(&app), names)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[test]
fn only_delete_selected_managed_weights() {
    let base = std::env::temp_dir().join(format!("muusic-weights-{}", std::process::id()));
    fs::create_dir(&base).unwrap();
    let folder = base.join("models/checkpoints");
    fs::create_dir_all(&folder).unwrap();
    let first = "yue2_3b_bf16.safetensors";
    let second = "yue2_3b_int8_convrot.safetensors";
    for n in [first, second, "unknown.safetensors"] {
        fs::write(folder.join(n), b"test").unwrap()
    }
    fs::write(base.join(first), b"external").unwrap();
    assert_eq!(managed(&base).len(), 2);
    for invalid in [
        "unknown.safetensors",
        "../../yue2_3b_bf16.safetensors",
        first,
    ] {
        assert!(remove_selected(&base, vec![first.into(), invalid.into()]).is_err());
        assert!(folder.join(first).exists());
    }
    assert_eq!(
        remove_selected(&base, vec![first.into(), second.into()]).unwrap(),
        8
    );
    assert!(managed(&base).is_empty());
    fs::remove_file(folder.join("unknown.safetensors")).unwrap();
    fs::remove_file(base.join(first)).unwrap();
    for d in [folder, base.join("models"), base] {
        fs::remove_dir(d).unwrap()
    }
}
