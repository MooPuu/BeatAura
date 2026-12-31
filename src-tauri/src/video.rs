use std::{
    fs::{self, File},
    io::{Seek, SeekFrom, Write},
    path::PathBuf,
    sync::Mutex,
};

struct Render {
    file: Option<File>,
    tmp: PathBuf,
    dest: PathBuf,
    thumbnail: Option<Vec<u8>>,
}
impl Drop for Render {
    fn drop(&mut self) {
        self.file.take();
        let _ = fs::remove_file(&self.tmp);
    }
}
static RENDER: Mutex<Option<Render>> = Mutex::new(None);

#[tauri::command]
pub async fn video_start(format: String) -> Result<bool, String> {
    if !matches!(format.as_str(), "mp4" | "webm") {
        return Err("Unsupported video format".into());
    }
    let Some(f) = rfd::AsyncFileDialog::new()
        .add_filter("Music video", &[&format])
        .set_file_name(format!("Music video.{format}"))
        .save_file()
        .await
    else {
        return Ok(false);
    };
    let dest = f.path().to_owned();
    if !dest
        .extension()
        .and_then(|e| e.to_str())
        .is_some_and(|ext| ext.eq_ignore_ascii_case(&format))
    {
        return Err(format!("Save the video with a .{format} extension"));
    }
    let tmp = dest.with_file_name(format!(
        ".beataura-{}.part",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    ));
    let file = File::create_new(&tmp).map_err(|e| e.to_string())?;
    *RENDER.lock().unwrap() = Some(Render {
        file: Some(file),
        tmp,
        dest,
        thumbnail: None,
    });
    Ok(true)
}
#[tauri::command]
pub fn video_chunk(request: tauri::ipc::Request<'_>) -> Result<(), String> {
    let tauri::ipc::InvokeBody::Raw(bytes) = request.body() else {
        return Err("Expected video bytes".into());
    };
    if bytes.len() < 8 {
        return Err("Missing video offset".into());
    }
    let pos = u64::from_le_bytes(bytes[..8].try_into().unwrap());
    let mut state = RENDER.lock().unwrap();
    let file = state
        .as_mut()
        .and_then(|s| s.file.as_mut())
        .ok_or("No active export")?;
    file.seek(SeekFrom::Start(pos))
        .and_then(|_| file.write_all(&bytes[8..]))
        .map_err(|e| e.to_string())
}
#[tauri::command]
pub fn video_thumbnail(request: tauri::ipc::Request<'_>) -> Result<(),String> {
    let tauri::ipc::InvokeBody::Raw(bytes) = request.body() else {return Err("Expected PNG".into())};
    if !bytes.starts_with(b"\x89PNG\r\n\x1a\n") || bytes.len()>96*1024*1024 {return Err("Invalid thumbnail".into())}
    RENDER.lock().unwrap().as_mut().ok_or("No active export")?.thumbnail=Some(bytes.clone());
    Ok(())
}
#[tauri::command]
pub fn video_finish(save: bool) -> Result<(), String> {
    if let Some(mut r) = RENDER.lock().unwrap().take() {
        if save {
            r.file
                .take()
                .unwrap()
                .sync_all()
                .map_err(|e| e.to_string())?;
            fs::rename(&r.tmp, &r.dest).map_err(|e| e.to_string())?;
            if let Some(png)=r.thumbnail.take(){
                File::create_new(r.dest.with_extension("png")).and_then(|mut f|f.write_all(&png))
                    .map_err(|e|format!("Video saved. Could not save thumbnail: {e}"))?;
            }
        }
    }
    Ok(())
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn cancel_preserves_previous_export_and_commit_replaces_it() {
        let path = std::env::temp_dir().join(format!("muusic-video-test-{}", std::process::id()));
        fs::create_dir(&path).unwrap();
        let dest = path.join("demo.mp4");
        let tmp = path.join("output.part");
        fs::write(&dest, b"original").unwrap();
        for save in [false, true] {
            let mut file = File::create_new(&tmp).unwrap();
            file.write_all(b"new").unwrap();
            *RENDER.lock().unwrap() = Some(Render {
                file: Some(file),
                tmp: tmp.clone(),
                dest: dest.clone(),
                thumbnail: Some(vec![1,2,3]),
            });
            video_finish(save).unwrap();
            assert_eq!(
                fs::read_to_string(&dest).unwrap(),
                if save { "new" } else { "original" }
            );
            assert!(!tmp.exists());
            assert_eq!(dest.with_extension("png").exists(),save);
        }
        fs::remove_file(dest.with_extension("png")).unwrap();
        fs::remove_file(dest).unwrap();
        fs::remove_dir(path).unwrap();
    }
}
