use serde_json::{json, Value};
use std::{
    collections::{HashMap, HashSet},
    mem::size_of,
    ptr::{null, null_mut},
};
use windows_sys::Win32::{
    Foundation::*,
    System::{
        Diagnostics::ToolHelp::*, Performance::*, ProcessStatus::*, SystemInformation::*,
        Threading::*,
    },
};

fn ticks(t: FILETIME) -> u64 {
    (t.dwHighDateTime as u64) << 32 | t.dwLowDateTime as u64
}

#[derive(Default)]
struct Sample {
    idle: u64,
    total: u64,
    ram: u64,
    pids: HashSet<u32>,
    times: HashMap<(u32, u64), u64>,
}
fn snapshot() -> Result<Sample, String> {
    let mut s = Sample::default();
    // Include WebView2, Python and encoder children. Creation time disambiguates reused PIDs.
    unsafe {
        let (mut idle, mut kernel, mut user) = Default::default();
        if GetSystemTimes(&mut idle, &mut kernel, &mut user) == 0 {
            return Err("CPU counters unavailable".into());
        }
        s.idle = ticks(idle);
        s.total = ticks(kernel) + ticks(user);
        let list = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
        if list == INVALID_HANDLE_VALUE {
            return Err("Process list unavailable".into());
        }
        let mut e = PROCESSENTRY32W {
            dwSize: size_of::<PROCESSENTRY32W>() as u32,
            ..Default::default()
        };
        let mut children: HashMap<u32, Vec<u32>> = HashMap::new();
        let mut ok = Process32FirstW(list, &mut e);
        while ok != 0 {
            children
                .entry(e.th32ParentProcessID)
                .or_default()
                .push(e.th32ProcessID);
            ok = Process32NextW(list, &mut e);
        }
        CloseHandle(list);
        let mut stack = vec![std::process::id()];
        while let Some(pid) = stack.pop() {
            if !s.pids.insert(pid) {
                continue;
            }
            if let Some(ids) = children.get(&pid) {
                stack.extend(ids)
            }
            let h = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid);
            if h.is_null() {
                continue;
            }
            let (mut start, mut end) = Default::default();
            if GetProcessTimes(h, &mut start, &mut end, &mut kernel, &mut user) != 0 {
                s.times
                    .insert((pid, ticks(start)), ticks(kernel) + ticks(user));
            }
            let mut m = PROCESS_MEMORY_COUNTERS::default();
            if K32GetProcessMemoryInfo(h, &mut m, size_of::<PROCESS_MEMORY_COUNTERS>() as u32) != 0
            {
                s.ram += m.WorkingSetSize as u64
            }
            CloseHandle(h);
        }
    }
    Ok(s)
}

// Query Windows GPU counters without starting a shell or requiring a vendor utility.
struct Query(PDH_HQUERY);
impl Drop for Query {
    fn drop(&mut self) {
        unsafe {
            if !self.0.is_null() {
                PdhCloseQuery(self.0);
            }
        }
    }
}
impl Query {
    fn open() -> Self {
        let mut q = null_mut();
        unsafe {
            PdhOpenQueryW(null(), 0, &mut q);
        }
        Self(q)
    }
    fn add(&self, path: &str) -> PDH_HCOUNTER {
        let mut c = null_mut();
        let name: Vec<_> = path.encode_utf16().chain([0]).collect();
        if !self.0.is_null() {
            unsafe {
                PdhAddEnglishCounterW(self.0, name.as_ptr(), 0, &mut c);
            }
        }
        c
    }
    fn collect(&self) {
        if !self.0.is_null() {
            unsafe {
                PdhCollectQueryData(self.0);
            }
        }
    }
    fn values(&self, c: PDH_HCOUNTER) -> Vec<(String, f64)> {
        if c.is_null() {
            return vec![];
        }
        let (mut bytes, mut count) = (0, 0);
        unsafe {
            if PdhGetFormattedCounterArrayW(c, PDH_FMT_DOUBLE, &mut bytes, &mut count, null_mut())
                != PDH_MORE_DATA
            {
                return vec![];
            }
            // PDH places both the aligned item array and UTF-16 names in this buffer.
            let mut data = vec![0u64; (bytes as usize).div_ceil(8)];
            let ptr = data.as_mut_ptr().cast::<PDH_FMT_COUNTERVALUE_ITEM_W>();
            if PdhGetFormattedCounterArrayW(c, PDH_FMT_DOUBLE, &mut bytes, &mut count, ptr) != 0 {
                return vec![];
            }
            let mut rows = vec![];
            for item in std::slice::from_raw_parts(ptr, count as usize) {
                if item.FmtValue.CStatus > 1 || item.szName.is_null() {
                    continue;
                }
                let mut n = 0;
                while *item.szName.add(n) != 0 {
                    n += 1
                }
                let name = String::from_utf16_lossy(std::slice::from_raw_parts(item.szName, n));
                rows.push((name, item.FmtValue.Anonymous.doubleValue));
            }
            rows
        }
    }
}
fn gpu(rows: Vec<(String, f64)>, pids: &HashSet<u32>, engines: bool) -> (Option<f64>, Option<f64>) {
    let mut totals = HashMap::new();
    for (key, v) in rows {
        let Some((pid, engine)) = key.strip_prefix("pid_").and_then(|x| x.split_once('_')) else {
            continue;
        };
        let pair = totals.entry(engine.to_owned()).or_insert((0., 0.));
        pair.0 += v;
        if pid.parse().is_ok_and(|p: u32| pids.contains(&p)) {
            pair.1 += v;
        }
    }
    if totals.is_empty() {
        return (None, None);
    }
    let (a, b) = totals.into_values().fold((0f64, 0f64), |(x, y), (u, v)| {
        if engines {
            (x.max(u).min(100.), y.max(v).min(100.))
        } else {
            (x + u, y + v)
        }
    });
    (Some(a), Some(b))
}
fn sample() -> Result<Value, String> {
    let query = Query::open();
    let engines = query.add(r"\GPU Engine(*)\Utilization Percentage");
    let video = query.add(r"\GPU Process Memory(*)\Dedicated Usage");
    let adapters = query.add(r"\GPU Adapter Memory(*)\Dedicated Usage");
    query.collect();
    let before = snapshot()?;
    std::thread::sleep(std::time::Duration::from_millis(950));
    let after = snapshot()?;
    query.collect();
    let dt = after.total.saturating_sub(before.total).max(1);
    let cpu = dt.saturating_sub(after.idle.saturating_sub(before.idle));
    let app: u64 = after
        .times
        .iter()
        .map(|(key, t)| t.saturating_sub(*before.times.get(key).unwrap_or(t)))
        .sum();
    let mut mem = MEMORYSTATUSEX {
        dwLength: size_of::<MEMORYSTATUSEX>() as u32,
        ..Default::default()
    };
    if unsafe { GlobalMemoryStatusEx(&mut mem) } == 0 {
        return Err("Memory counters unavailable".into());
    }
    let (gpu, app_gpu) = gpu(query.values(engines), &after.pids, true);
    let (_, app_video) = self::gpu(query.values(video), &after.pids, false);
    let adapters = query.values(adapters);
    let used = (!adapters.is_empty()).then(|| adapters.iter().map(|x| x.1).sum::<f64>());
    Ok(
        json!({"cpu":100.*cpu as f64/dt as f64,"appCpu":100.*app.min(dt) as f64/dt as f64,
    "ram":mem.ullTotalPhys-mem.ullAvailPhys,"totalRam":mem.ullTotalPhys,"appRam":after.ram,
    "gpu":gpu,"appGpu":app_gpu,"vram":used,"appVram":app_video,"adapters":adapters.len()}),
    )
}
#[tauri::command]
pub async fn usage_stats() -> Result<Value, String> {
    tauri::async_runtime::spawn_blocking(sample)
        .await
        .map_err(|e| e.to_string())?
}

#[test]
fn live_windows_sample() {
    let stats = sample().unwrap();
    println!("{stats}");
    assert!(stats["appRam"].as_u64().unwrap() > 0);
    assert!(stats["ram"].as_u64().unwrap() <= stats["totalRam"].as_u64().unwrap());
    assert!((0.0..=100.0).contains(&stats["cpu"].as_f64().unwrap()));
}

// A clean installation has no Python yet. Fetch static PC information off the
// scan path so models appear without waiting for Windows management services.
#[tauri::command]
pub async fn hardware(app: tauri::AppHandle) -> Result<Value, String> {
    use std::os::windows::process::CommandExt;
    tauri::async_runtime::spawn_blocking(move||{
        let result=std::process::Command::new("powershell.exe")
            .creation_flags(super::NO_WINDOW)
            .current_dir(super::root(&app))
            .args(["-NoProfile","-NonInteractive","-Command",r#"
            [Console]::OutputEncoding = [Text.Encoding]::UTF8
            $os = Get-CimInstance Win32_OperatingSystem
            $gpu = Get-CimInstance Win32_VideoController | Sort-Object AdapterRAM -Descending | Select-Object -First 1
            $disk = [IO.DriveInfo]::new((Get-Location).Drive.Root)
            $info = @{cpu=(Get-ItemProperty 'HKLM:\HARDWARE\DESCRIPTION\System\CentralProcessor\0').ProcessorNameString; cores=[Environment]::ProcessorCount; ram=[Math]::Round($os.TotalVisibleMemorySize/1MB,1); ramUsed=[Math]::Round(100*(1-$os.FreePhysicalMemory/$os.TotalVisibleMemorySize)); os=$os.Caption; free=$disk.AvailableFreeSpace; total=$disk.TotalSize; gpu=$gpu.Name; driver=$gpu.DriverVersion}
            if (Get-Command nvidia-smi.exe -ErrorAction SilentlyContinue) {
                $line = nvidia-smi.exe --query-gpu=name,memory.total,memory.used,driver_version --format=csv,noheader,nounits | Select-Object -First 1
                if ($line) { $v=$line -split ', '; $info.gpu=$v[0]; $info.vram=[int]$v[1]; $info.gpuUsed=[int]$v[2]; $info.driver=$v[3] }
            }
            $info | ConvertTo-Json -Compress
            "#]).output().map_err(|e|e.to_string())?;
        serde_json::from_slice(&result.stdout).map_err(|e|e.to_string())
    }).await.map_err(|e|e.to_string())?
}
