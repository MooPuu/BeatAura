// Read-only discovery. Never descend through junctions or hydrate offline files.
use serde_json::{json, Value};
use std::{
    collections::HashMap,
    fs::{self, File},
    io::Read,
    os::windows::fs::MetadataExt,
    path::{Path, PathBuf},
    sync::atomic::{AtomicBool, Ordering},
};
use windows_sys::Win32::Storage::FileSystem::{GetDriveTypeW, GetLogicalDrives};

static STOP: AtomicBool = AtomicBool::new(false);
fn drives() -> Vec<PathBuf> {
    let mask = unsafe { GetLogicalDrives() };
    (0..26)
        .filter(|i| mask & (1 << i) != 0)
        .filter_map(|i| {
            let drive = format!("{}:\\", (b'A' + i) as char);
            let path: Vec<_> = drive.encode_utf16().chain([0]).collect();
            matches!(unsafe { GetDriveTypeW(path.as_ptr()) }, 2 | 3).then(|| PathBuf::from(drive))
        })
        .collect()
}

pub(crate) fn valid(path: &Path, size: u64) -> bool {
    let Ok(m) = path.metadata() else { return false };
    if !m.is_file() || m.len() != size || m.file_attributes() & 0x401000 != 0 {
        return false;
    }
    if !path
        .extension()
        .is_some_and(|e| e.eq_ignore_ascii_case("safetensors"))
    {
        return true;
    }
    let Ok(mut f) = File::open(path) else {
        return false;
    };
    let mut bytes = [0; 8];
    if f.read_exact(&mut bytes).is_err() {
        return false;
    }
    let len = u64::from_le_bytes(bytes);
    if !(3..100_000_000).contains(&len) || len + 8 >= size {
        return false;
    }
    let mut buf = vec![0; len as usize];
    if f.read_exact(&mut buf).is_err() {
        return false;
    }
    let Ok(Value::Object(map)) = serde_json::from_slice(&buf) else {
        return false;
    };
    map.into_iter().any(|(key, v)| {
        key != "__metadata__" && v["data_offsets"][1].as_u64() == Some(size - 8 - len)
    })
}

fn search(mut roots: Vec<PathBuf>, deep: bool) -> Value {
    let catalog: HashMap<String, Value> =
        serde_json::from_str(include_str!("../../src/catalog.json")).unwrap();
    let lookup: HashMap<_, _> = catalog
        .keys()
        .map(|s| (s.to_ascii_lowercase(), s))
        .collect();
    let mut found = serde_json::Map::new();
    roots.reverse();
    while let Some(dir) = roots.pop() {
        if deep && STOP.load(Ordering::Relaxed) {
            return Value::Null;
        }
        let Ok(entries) = fs::read_dir(&dir) else {
            continue;
        };
        for entry in entries.flatten() {
            let Ok(kind) = entry.file_type() else {
                continue;
            };
            if kind.is_dir() {
                if matches!(
                    entry
                        .file_name()
                        .to_string_lossy()
                        .to_ascii_lowercase()
                        .as_str(),
                    "$recycle.bin"
                        | "system volume information"
                        | "windows"
                        | ".git"
                        | "node_modules"
                        | "python_embeded"
                        | ".venv"
                        | "blobs"
                        | "ebwebview"
                ) {
                    continue;
                }
                if entry
                    .metadata()
                    .is_ok_and(|m| m.file_attributes() & 0x401400 == 0)
                {
                    roots.push(entry.path())
                }
            } else {
                let filename = entry.file_name().to_string_lossy().to_ascii_lowercase();
                if let Some(&name) = lookup.get(&filename) {
                    if !found.contains_key(name)
                        && valid(&entry.path(), catalog[name]["size"].as_u64().unwrap())
                    {
                        found.insert(name.clone(), json!(entry.path()));
                    }
                }
            }
        }
        if found.len() == lookup.len() {
            break;
        }
    }
    Value::Object(found)
}

// This path also works on a clean PC with no Python interpreter.
pub fn initial(root: &Path, data: &Value) -> Value {
    let home = PathBuf::from(std::env::var_os("USERPROFILE").unwrap_or_default());
    let mut paths = vec![root.join("models")];
    if let Some(folders) = data["folders"].as_array() {
        paths.extend(folders.iter().filter_map(Value::as_str).map(PathBuf::from));
    }
    paths.extend(
        [
            "AppData/Local/Comfy-Desktop/ComfyUI-Shared/models",
            "Documents/ComfyUI/models",
            "ComfyUI/models",
            "Downloads",
            ".cache/huggingface/hub",
            "Documents/AI Models/models",
        ]
        .map(|s| home.join(s)),
    );
    for drive in drives() {
        paths.extend(
            [
                "ComfyUI/models",
                "ComfyUI_windows_portable/ComfyUI/models",
                "pinokio/api/comfy.git/app/models",
                "Downloads",
            ]
            .map(|s| drive.join(s)),
        );
    }
    let mut files = search(paths, false);
    if let Some(custom)=data["customWeights"].as_object() {
        for (name,entry) in custom {
            if name.contains(['/', '\\', ':']) { continue; }
            if let (Some(path),Some(size))=(entry["path"].as_str(),entry["size"].as_u64()) {
                let path=Path::new(path);
                if path.file_name().and_then(|n|n.to_str())==Some(name.as_str()) && valid(path,size) {
                    files[name]=json!(path);
                }
            }
        }
    }
    if let Some(known) = data["known"].as_array() {
        let catalog: Value = serde_json::from_str(include_str!("../../src/catalog.json")).unwrap();
        for name in known.iter().filter_map(Value::as_str) {
            let path = Path::new(name);
            if let Some(key) = path.file_name().and_then(|n| n.to_str()) {
                if files[key].is_null()
                    && catalog[key]["size"]
                        .as_u64()
                        .is_some_and(|size| valid(path, size))
                {
                    files[key] = json!(path);
                }
            }
        }
    }
    json!({"files":files,"folder":root.join("models"),"home":root,"library":data["library"],"engine":""})
}

#[tauri::command]
pub async fn search_drives() -> Result<Value, String> {
    STOP.store(false, Ordering::Relaxed);
    tauri::async_runtime::spawn_blocking(|| search(drives(), true))
        .await
        .map_err(|e| e.to_string())
}
#[tauri::command]
pub fn stop_search() {
    STOP.store(true, Ordering::Relaxed);
}

#[test]
fn reject_unfinished_weights() {
    let p = std::env::temp_dir().join(format!("muusic-scan-{}.safetensors", std::process::id()));
    let header = br#"{"test":{"data_offsets":[0,1]}}"#;
    let mut data = (header.len() as u64).to_le_bytes().to_vec();
    data.extend_from_slice(header);
    data.push(1);
    fs::write(&p, &data).unwrap();
    assert!(valid(&p, data.len() as u64));
    assert!(!valid(&p, data.len() as u64 + 1));
    fs::write(&p, vec![0; data.len()]).unwrap();
    assert!(!valid(&p, data.len() as u64));
    fs::remove_file(p).unwrap();
}
