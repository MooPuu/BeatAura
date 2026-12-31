//! Catalog-only downloads independent of Python and the generation runtime.
use super::{CANCELLED, NO_WINDOW};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{
    fs::{self, File},
    io::Read,
    os::windows::{fs::MetadataExt, process::CommandExt},
    path::Path,
    process::{Command, Stdio},
    sync::{
        atomic::{AtomicBool, Ordering},
        Mutex,
    },
    time::Duration,
};
use tauri::ipc::Channel;

static TRANSFER: Mutex<()> = Mutex::new(());
fn check(cancel: &AtomicBool) -> Result<(), String> {
    if cancel.load(Ordering::SeqCst) {
        Err("Cancelled".into())
    } else {
        Ok(())
    }
}

fn commit(
    tmp: &Path,
    target: &Path,
    size: u64,
    hash: &str,
    cancel: &AtomicBool,
) -> Result<(), String> {
    check(cancel)?;
    let mut input = File::open(tmp).map_err(|e| e.to_string())?;
    if input.metadata().map_err(|e| e.to_string())?.len() != size {
        return Err("Incomplete model file. Resume the download.".into());
    }
    let mut digest = Sha256::new();
    let mut buf = vec![0; 1024 * 1024];
    loop {
        check(cancel)?;
        let read = input.read(&mut buf).map_err(|e| e.to_string())?;
        if read == 0 {
            break;
        }
        digest.update(&buf[..read]);
    }
    drop(input);
    check(cancel)?;
    if digest
        .finalize()
        .iter()
        .map(|b| format!("{b:02x}"))
        .collect::<String>()
        != hash
    {
        fs::remove_file(tmp).map_err(|e| e.to_string())?;
        return Err("Checksum failed. Download the model again.".into());
    }
    // A hard link creates the final name atomically and never replaces a file.
    if target.exists() {
        return Err("Destination already exists. Rescan the model folder.".into());
    }
    if fs::hard_link(tmp, target).is_ok() {
        let _ = fs::remove_file(tmp);
    } else if !target.exists() {
        fs::rename(tmp, target).map_err(|e| e.to_string())?;
    } else {
        return Err("Destination already exists.".into());
    }
    Ok(())
}

pub fn download(root: &Path, data: &Value, updates: &Channel<String>) -> Result<Value, String> {
    let _guard = TRANSFER
        .try_lock()
        .map_err(|_| "Another transfer is already active")?;
    let catalog: Value = serde_json::from_str(include_str!("../../src/catalog.json")).unwrap();
    let names = data["files"].as_array().ok_or("Missing file list")?;
    let curl = std::path::PathBuf::from(
        std::env::var_os("SystemRoot").ok_or("Missing Windows directory")?,
    )
    .join("System32/curl.exe");
    for (idx, item) in names.iter().enumerate() {
        check(&CANCELLED)?;
        let name = item.as_str().ok_or("Invalid name")?;
        let info = catalog.get(name).ok_or("Unknown model file")?;
        let size = info["size"].as_u64().ok_or("Missing size")?;
        let dir = root.join("models").join(info["category"].as_str().unwrap());
        fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
        let target = dir.join(name);
        if target.exists() {
            return Err(format!(
                "{name} already exists. Rescan or inspect the file before retrying."
            ));
        }
        let tmp = target.with_extension("part");
        let start = match fs::symlink_metadata(&tmp) {
            Ok(m) if m.is_file() && m.file_attributes() & 0x400 == 0 => m.len(),
            Ok(_) => return Err("Invalid partial file".into()),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => 0,
            Err(e) => return Err(e.to_string()),
        };
        if start > size {
            return Err(format!(
                "Oversized partial file for {name}. Inspect the Models folder."
            ));
        }
        let report = |n| {
            let _=updates.send(format!("progress {}",json!({"stage":format!("Downloading {} / {} · {name}",idx+1,names.len()),"step":n,"total":size})));
        };
        if start < size {
            report(start);
            let mut child = Command::new(&curl)
                .args([
                    "-q",
                    "--fail",
                    "--silent",
                    "--location",
                    "--proto",
                    "=https",
                    "--proto-redir",
                    "=https",
                    "--connect-timeout",
                    "30",
                    "--speed-limit",
                    "1",
                    "--speed-time",
                    "90",
                    "--continue-at",
                    "-",
                    "--output",
                ])
                .arg(&tmp)
                .arg(info["url"].as_str().unwrap())
                .creation_flags(NO_WINDOW)
                .stdin(Stdio::null())
                .stdout(Stdio::null())
                .stderr(Stdio::null())
                .spawn()
                .map_err(|e| format!("Cannot start Windows curl: {e}"))?;
            loop {
                if CANCELLED.load(Ordering::SeqCst) {
                    let _ = child.kill();
                    let _ = child.wait();
                    return Err("Cancelled".into());
                }
                match child.try_wait() {
                    Ok(Some(status)) if status.success() => break,
                    Ok(Some(status)) => {
                        return Err(format!(
                        "Download failed for {name} ({status}). Check your connection and retry."
                    ))
                    }
                    Ok(None) => report(tmp.metadata().map_or(start, |m| m.len())),
                    Err(e) => {
                        let _ = child.kill();
                        let _ = child.wait();
                        return Err(e.to_string());
                    }
                }
                std::thread::sleep(Duration::from_millis(180));
            }
        }
        let _ = updates.send(format!("Verifying {name}"));
        commit(
            &tmp,
            &target,
            size,
            info["sha"].as_str().unwrap(),
            &CANCELLED,
        )?;
    }
    Ok(json!("Model files ready"))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn cancellation_keeps_partial_and_never_replaces_completed_weights() {
        let dir = std::env::temp_dir().join(format!("beataura-transfer-{}", std::process::id()));
        fs::create_dir(&dir).unwrap();
        let part = dir.join("a.part");
        let dest = dir.join("a.safetensors");
        fs::write(&part, b"abc").unwrap();
        let hash = String::from("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
        let cancel = AtomicBool::new(true);
        assert_eq!(
            commit(&part, &dest, 3, &hash, &cancel).unwrap_err(),
            "Cancelled"
        );
        assert!(part.exists() && !dest.exists());
        cancel.store(false, Ordering::SeqCst);
        commit(&part, &dest, 3, &hash, &cancel).unwrap();
        fs::write(&part, b"xyz").unwrap();
        assert!(commit(&part, &dest, 3, &hash, &cancel).is_err());
        assert_eq!(fs::read(&dest).unwrap(), b"abc");
        fs::remove_file(dest).unwrap();
        fs::remove_dir(dir).unwrap()
    }
}
