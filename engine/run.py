import json, sys, subprocess as sp, shutil, time, os, urllib.request as http, hashlib, re, platform
from pathlib import Path as P

home = P.home()
desktop = home / "AppData/Local/Comfy-Desktop"
root = P.cwd()
models = P(os.environ.get("MUUSIC_MODELS", root / "models"))
# The desktop executable embeds both modules in one isolated Python process.
if "local_llm" not in globals() and "__file__" in globals():
    exec(P(__file__).with_name("tools.py").read_text(encoding="utf8"))
catalog = json.loads(sys.stdin.readline())
p = json.loads(sys.stdin.readline())
for name,entry in (p.get("customWeights") or {}).items():
    if name not in catalog and isinstance(entry,dict) and P(name).name==name and entry.get("category") in ("checkpoints","diffusion_models","text_encoders","vae"):
        catalog[name]=entry
library = P(p.get("library") or root / "library")
library.mkdir(parents=True, exist_ok=True)


def progress(msg):
    print(json.dumps(msg), flush=True)


rev = "2fc215745ef863d513117bf581df75c3a3053106"
core = root / ("ComfyUI-" + rev)
py = root / "env/Scripts/python.exe"


def runtime():
    return (
        (py, core)
        if py.exists() and (core / "nodes.py").exists() and (root / "ready").exists()
        else (None, None)
    )


def scan():
    found = {}
    for name, entry in (p.get("customWeights") or {}).items():
        if name not in catalog or not isinstance(entry,dict):continue
        path=P(entry.get("path",""))
        if path.name!=name:continue
        try:
            size=path.stat().st_size
            if size!=entry.get("size") or size<16:continue
            with path.open("rb") as stream:
                length=int.from_bytes(stream.read(8),"little")
                if not 2<length<min(size-8,100000000):continue
                header=json.loads(stream.read(length))
                if not isinstance(header,dict) or not any(isinstance(v,dict) and v.get("data_offsets",[0,0])[-1]==size-8-length for k,v in header.items() if k!="__metadata__"):continue
            found[name]=str(path.absolute())
        except (OSError,ValueError,TypeError,IndexError):pass
    roots = [
        models,
        *map(P, p.get("folders", [])),
        desktop / "ComfyUI-Shared/models",
        home / "Documents/ComfyUI/models",
        home / "ComfyUI/models",
        home / "Downloads",
        home / ".cache/huggingface/hub",
        home / "Documents/AI Models/models",
    ]
    import ctypes
    for drive in "ABCDEFGHIJKLMNOPQRSTUVWXYZ":
        if ctypes.windll.kernel32.GetDriveTypeW(drive + ":\\") not in (2, 3):
            continue
        for path in [
            "Downloads",
            "ComfyUI/models",
            "ComfyUI_windows_portable/ComfyUI/models",
            "pinokio/api/comfy.git/app/models",
        ]:
            roots.append(P(drive + ":/") / path)
    by_name = {n.casefold(): n for n in catalog}
    # Recheck indexed hits without walking their entire drive on each job.
    for index, folder in enumerate([*roots, *map(P, p.get("known", []))]):
        rows = [(folder.parent, [], [folder.name])] if index >= len(roots) else os.walk(folder)
        for base, dirs, files in rows:
            dirs[:] = [
                d
                for d in dirs
                if d not in [".git", "node_modules", ".venv", "python_embeded", "blobs"]
            ]
            for filename in files:
                name = by_name.get(filename.casefold())
                if not name or name in found:
                    continue
                f = P(base) / filename
                try:
                    size = f.stat().st_size
                    if size != catalog[name]["size"]:
                        continue
                    # Reject preallocated, unfinished downloads without reading gigabytes.
                    if name.endswith(".safetensors"):
                        with f.open("rb") as stream:
                            length = int.from_bytes(stream.read(8), "little")
                            if not 2 < length < min(size-8, 100000000):
                                continue
                            header = json.loads(stream.read(length))
                            if not isinstance(header, dict) or not any(
                                isinstance(v,dict) and v.get("data_offsets", [0,0])[-1] == size-8-length
                                for k,v in header.items() if k != "__metadata__"
                            ):
                                continue
                    found[name] = str(f.absolute())
                except (OSError, ValueError, TypeError, IndexError, KeyError, RecursionError):
                    pass
    return found


def specs():
    def query(*args):
        try:
            return sp.check_output(
                args, timeout=10, stderr=sp.DEVNULL, text=True
            ).strip()
        except Exception:
            return ""

    import winreg, ctypes

    with winreg.OpenKey(
        winreg.HKEY_LOCAL_MACHINE, r"HARDWARE\DESCRIPTION\System\CentralProcessor\0"
    ) as k:
        cpu = winreg.QueryValueEx(k, "ProcessorNameString")[0]
    mem = (ctypes.c_ulonglong * 8)()
    mem[0] = 64
    ctypes.windll.kernel32.GlobalMemoryStatusEx(mem)
    total_ram, avail_ram, ram_load = mem[1], mem[2], (mem[0] >> 32) & 0xFFFFFFFF
    gpu, vram, used_vram, driver = "", 0, 0, ""
    smi = query(
        "nvidia-smi",
        "--query-gpu=name,memory.total,memory.used,driver_version",
        "--format=csv,noheader,nounits",
    )
    if smi:
        parts = [s.strip() for s in smi.splitlines()[0].split(",")]
        if len(parts) >= 4:
            gpu = parts[0]
            try:
                vram, used_vram = int(float(parts[1])), int(float(parts[2]))
            except ValueError:
                pass
            driver = parts[3]
    else:
        gpu = query(
            "powershell.exe",
            "-NoProfile",
            "-Command",
            "(Get-CimInstance Win32_VideoController).Name",
        )
    disk = shutil.disk_usage(root)
    site = root / "env/Lib/site-packages"
    torch_ver, cuda_ver = "", ""
    for dist in site.glob("torch-*.dist-info"):
        torch_ver = dist.name.split("-")[1]
        break
    try:
        ver = (site / "torch/version.py").read_text()
        m = re.search(r"""cuda\s*[:=][^"']*["']([^"']+)["']""", ver)
        cuda_ver = m.group(1) if m else ""
    except OSError:
        pass
    return dict(
        cpu=cpu,
        cores=os.cpu_count() or 0,
        gpu=gpu or "Unknown",
        vram=vram,
        gpuUsed=used_vram,
        driver=driver,
        ram=round(total_ram / 1073741824, 1),
        ramUsed=ram_load,
        ramFree=round(avail_ram / 1073741824, 1),
        free=disk.free,
        total=disk.total,
        engine=str(runtime()[1] or ""),
        stemsReady=(site/"onnxruntime").is_dir(),
        pyver=platform.python_version() if py.exists() else "",
        torch=torch_ver,
        cuda=cuda_ver,
        files=scan(),
        folder=str(models),
        library=str(library),
        os=platform.platform(),
        home=str(root),
    )


def diagnose():
    checks = []

    def add(ok, text):
        checks.append(dict(ok=bool(ok), text=text))

    py_ok, core_ok, ready = py.exists(), (core / "nodes.py").exists(), (root / "ready").exists()
    add(py_ok, "Private Python environment " + ("found" if py_ok else "missing"))
    add(core_ok, "Inference source " + ("found" if core_ok else "missing"))
    add(ready, "Runtime " + ("ready" if ready else "not installed"))
    if py_ok and ready:
        try:
            out = sp.check_output(
                [
                    py,
                    "-I",
                    "-c",
                    "import json,torch;print(json.dumps([torch.__version__,torch.cuda.is_available(),torch.cuda.get_device_name(0) if torch.cuda.is_available() else '']))",
                ],
                text=True,
                timeout=90,
                stderr=sp.STDOUT,
            ).strip().splitlines()[-1]
            ver, cuda, name = json.loads(out)
            add(
                True,
                "PyTorch " + ver + " · " + ("CUDA ready on " + name if cuda else "CPU mode, no CUDA device"),
            )
        except Exception as e:
            lines = str(e).strip().splitlines() or ["unknown error"]
            add(False, "PyTorch check failed · " + lines[-1][:140])
        try:
            mod = sp.run(
                [py, "-I", "-c", "import av, safetensors"],
                capture_output=True,
                text=True,
                timeout=90,
            )
            tail = (mod.stderr.strip().splitlines() or ["unknown error"])[-1][:140]
            add(mod.returncode == 0, "Audio modules " + ("import correctly" if mod.returncode == 0 else "failed · " + tail))
        except Exception as e:
            add(False, "Audio modules check failed · " + str(e)[:120])
    selected = p.get("files") or []
    found = scan()
    missing_sel = [n for n in selected if n not in found]
    add(
        not missing_sel,
        f"Selected weights {len(selected) - len(missing_sel)}/{len(selected)} available"
        + (" · missing " + ", ".join(missing_sel) if missing_sel else ""),
    )
    have = sum(catalog[n]["size"] for n in found if n in catalog)
    need = sum(v["size"] for v in catalog.values())
    add(True, f"Weights on disk {len(found)} of {len(catalog)} files · {have / 1073741824:.1f} of {need / 1073741824:.1f} GB")
    disk = shutil.disk_usage(root)
    add(disk.free > 5 * 1073741824, f"Free space {disk.free / 1073741824:.1f} GB on the data drive")
    for label, folder in [("Library", library), ("Models", models), ("Data", root)]:
        try:
            folder.mkdir(parents=True, exist_ok=True)
            probe = folder / ".muusic-write-test"
            probe.write_text("")
            probe.unlink()
            add(True, label + " folder is writable")
        except Exception as e:
            add(False, label + " folder is not writable · " + str(e)[:80])
    return checks


def check():
    if (root / "stop").exists():
        raise ValueError("Cancelled")


def download():
    found = scan()
    for name in p["files"]:
        info = catalog[name]
        target = models / info["category"] / name
        source = found.get(name)
        if source and (not p.get("localize") or P(source) == target):
            continue
        target.parent.mkdir(parents=True, exist_ok=True)
        if source:
            if target.exists() or shutil.disk_usage(models).free < info["size"]:
                raise ValueError("Check destination and free space for " + name)
            import tempfile
            digest = hashlib.sha256()
            with tempfile.NamedTemporaryFile(dir=target.parent,delete=False,suffix=".part") as out:
                copy = P(out.name)
                try:
                    with open(source,"rb") as src:
                        last = 0
                        while data := src.read(4*1024**2):
                            check()
                            digest.update(data)
                            out.write(data)
                            if time.time()-last > .4:
                                progress(f"Copying {name} · {out.tell()/info['size']:.1%}")
                                last = time.time()
                    out.close()
                    if digest.hexdigest()!=info["sha"]:
                        raise ValueError("Checksum mismatch for " + name)
                    copy.rename(target)
                finally:
                    out.close()
                    copy.unlink(missing_ok=True)
            continue
        tmp = target.with_suffix(".part")
        n = tmp.stat().st_size if tmp.exists() else 0
        size = info["size"]
        if shutil.disk_usage(root).free < size - n:
            raise ValueError("Insufficient free space")
        if n < size:
            req = http.Request(info["url"], headers={"Range": f"bytes={n}-"})
            with http.urlopen(req, timeout=90) as response:
                if response.status != 206:
                    n = 0
                with tmp.open("ab" if n else "wb") as out:
                    last = 0
                    while data := response.read(1024**2):
                        check()
                        n += out.write(data)
                        if time.time() - last > 0.3:
                            progress(f"{name} · {n / size:.1%}")
                            last = time.time()
        progress("Verifying " + name)
        with tmp.open("rb") as f:
            if hashlib.file_digest(f, "sha256").hexdigest() != info["sha"]:
                tmp.unlink()
                raise ValueError("Checksum mismatch. Retry download.")
        tmp.replace(target)
    return "Model files ready"


def graph(x):
    g = {}

    def node(kind, **args):
        key = str(len(g) + 1)
        g[key] = dict(class_type=kind, inputs=args)
        return [key, 0]

    seed = x["seed"]
    names = x["files"]
    lyrics = x["lyrics"]
    if x["instrumental"]:
        words = re.sub(r"\[[^\]]*\]", "", lyrics).strip()
        if not words:
            # ACE-Step accepts [instrumental] with optional structure tags; the
            # other two models take empty lyrics for instrumental output.
            lyrics = (
                ("[instrumental]\n" + lyrics.strip()).strip()
                if x["model"] == "ACE-Step 1.5"
                else ""
            )
    duration = x["duration"]
    style = x["prompt"]
    neg = None
    if x["model"].startswith("Stable Audio"):
        model = node("CheckpointLoaderSimple", ckpt_name=names[0])
        vae = [model[0], 2]
        clip = node("CLIPLoader", clip_name=names[1], type="stable_audio", device="default")
        pos = node("CLIPTextEncode", clip=clip, text=style)
        neg = node("CLIPTextEncode", clip=clip, text=x.get("negative",""))
        if x.get("reference"):
            audio = node("LibraryAudio", name=x["reference"], seconds=duration)
            latent = node("VAEEncodeAudio", audio=audio, vae=vae)
        else:
            latent = node("EmptyLatentAudio", seconds=duration, batch_size=1)
    elif x["model"] == "ACE Music Flash":
        model = node("CheckpointLoaderSimple", ckpt_name=names[0])
        vae = [model[0], 2]
        pos = node("TextEncodeAceMusicFlash", clip=[model[0],1], caption=style,
                   lyrics=lyrics, seed=seed, duration=duration, use_abc=x["planning"],
                   abc=x.get("abc",""), loop_depth=x.get("depth",2),
                   music_temperature=x["temperature"], music_top_k=x.get("topK",100),
                   music_top_p=x.get("topP",.95))
        latent = node("EmptyAceMusicFlashLatentAudio", seconds=[pos[0],1], batch_size=1)
    elif x["model"] == "YuE2":
        model = node("CheckpointLoaderSimple", ckpt_name=names[0])
        vae = [model[0], 2]
        common = dict(
            style=style, clip=[model[0], 1], lyrics=lyrics, seed=seed, mode=x["mode"]
        )
        abc = (
            node(
                "YuE2GenerateABC",
                **common,
                max_abc_tokens=8192,
                temperature=0.7,
                top_p=0.9,
                top_k=30,
                repetition_penalty=1.005,
                penalty_window=100,
            )
            if x["planning"]
            else ""
        )
        pos = node(
            "YuE2GenerateMusic",
            **common,
            abc=abc,
            max_duration=duration,
            temperature=x["temperature"],
            top_p=x.get("topP",0.95),
            top_k=x.get("topK",100),
            repetition_penalty=x.get("penalty",1.2),
            # Leave cfg_scale unset to match the YuE2 template: 1.0 with ABC
            # planning and 1.01 when ABC is empty.
        )
        latent = node("EmptyYuE2LatentAudio", seconds=[pos[0], 1], batch_size=1)
    else:
        aio=x["model"]=="ACE-Step 1.5" and len(names)==1
        if aio:
            model=node("CheckpointLoaderSimple",ckpt_name=names[0])
            vae=[model[0],2]
        else:
            model = node("UNETLoader", unet_name=names[0], weight_dtype="default")
            vae = node("VAELoader", vae_name=names[-1])
        if x["model"] == "MiniMax Music 3":
            clip = node(
                "CLIPLoader", clip_name=names[1], type="minimax", device="default"
            )
            pos = node(
                "MiniMaxMusic3TextEncode",
                clip=clip,
                caption=style,
                lyrics=lyrics,
                seed=seed,
                max_duration=duration,
                cfg_scale=x["cfg"],
                top_k=x.get("topK",50),
            )
            latent = node(
                "EmptyMiniMaxMusic3LatentAudio", seconds=[pos[0], 1], batch_size=1
            )
        else:
            clip = [model[0],1] if aio else node(
                "DualCLIPLoader",
                clip_name1=names[1],
                clip_name2=names[2],
                type="ace",
                device="default",
            )
            model = node("ModelSamplingAuraFlow", model=model, shift=x["shift"])
            pos = node(
                "TextEncodeAceStepAudio1.5",
                clip=clip,
                tags=style,
                lyrics=lyrics,
                seed=seed,
                bpm=x["bpm"],
                duration=duration,
                timesignature=x["meter"],
                language=x["language"],
                keyscale=x["key"],
                generate_audio_codes=x["codes"],
                # Planner guidance (2.0) is separate from the sampler CFG below.
                cfg_scale=x.get("plannerCfg",2.0),
                temperature=x["temperature"],
                top_p=x.get("topP",0.9),
                top_k=x.get("topK",0),
                min_p=0.0,
            )
            latent = node("EmptyAceStep1.5LatentAudio", seconds=duration, batch_size=1)
    neg = neg or node("ConditioningZeroOut", conditioning=pos)
    samples = node(
        "KSampler",
        model=model,
        positive=pos,
        negative=neg,
        latent_image=latent,
        seed=seed,
        steps=x["steps"],
        cfg=x["cfg"],
        sampler_name=x["sampler"],
        scheduler=x["scheduler"],
        denoise=x["denoise"],
    )
    audio = (
        node(
            "VAEDecodeAudioTiled", samples=samples, vae=vae, tile_size=1536, overlap=64
        )
        if x["tiled"]
        else node("VAEDecodeAudio", samples=samples, vae=vae)
    )
    fmt = x["format"]
    prefix = re.sub(r"[^\w -]", "", x["title"])[:70].strip() or "Track"
    node(
        "SaveAudioAdvanced",
        audio=audio,
        filename_prefix=prefix,
        format=fmt,
        max_seconds=duration if x["model"] in ("YuE2", "MiniMax Music 3") else None,
        finishing={k:x.get(k) for k in ("fadeIn","fadeOut","normalize","mono","reverse","bitrate","loopable")},
    )
    return g


def install():
    import zipfile

    progress("Downloading inference modules")
    archive = root / "engine.zip"
    http.urlretrieve(
        "https://codeload.github.com/Comfy-Org/ComfyUI/zip/" + rev, archive
    )
    with archive.open("rb") as f:
        if (
            hashlib.file_digest(f, "sha256").hexdigest()
            != "6dca42b46d58c549b46ebf41ec9ec869eab6feacef3047539127896cc643cf6b"
        ):
            raise ValueError("Runtime checksum mismatch")
    with zipfile.ZipFile(archive) as z:
        z.extractall(root)
    archive.unlink()
    requirements = [
        s
        for s in (core / "requirements.txt").read_text().splitlines()
        if s and not s.startswith(("comfyui-", "#"))
    ]
    progress("Installing PyTorch and audio libraries")
    backend = "cu130" if shutil.which("nvidia-smi") else "cpu"
    with open("setup.log", "w", encoding="utf8") as log:
        for packages in [
            [
                "torch==2.12.1",
                "torchvision",
                "--index-url",
                "https://download.pytorch.org/whl/" + backend,
            ],
            requirements,
        ]:
            proc = sp.Popen(
                [root / "uv.exe", "pip", "install", "--python", py, *packages],
                stdout=sp.PIPE,
                stderr=sp.STDOUT,
                text=True,
                encoding="utf8",
                errors="replace",
            )
            for line in proc.stdout:
                log.write(line)
                if line.startswith(("Downloading ", "Prepared ", "Installed ")):
                    progress(line.strip())
            if proc.wait():
                raise ValueError(
                    "Package installation failed. See " + str(root / "setup.log")
                )
    (root / "ready").touch()
    return "Runtime installed"


def generate():
    if not runtime()[0]:
        raise ValueError("Install the runtime in Models")
    found = scan()
    if any(n not in found for n in p["files"]):
        raise ValueError("Missing or incomplete model files. Rescan in Models.")
    paths = [(catalog[n]["category"], str(P(found[n]).parent)) for n in p["files"]]
    progress("Loading audio engine")
    log = root / "engine.log"
    with log.open("w", encoding="utf8") as out:
        proc = sp.Popen(
            [py, "-I", "-u", "-X", "utf8", root / "worker.py"],
            stdin=sp.PIPE,
            stdout=out,
            stderr=out,
        )
        try:
            proc.stdin.write(
                json.dumps([str(core), paths, graph(p), str(library), p.get("threads",0)]).encode()
            )
            proc.stdin.close()
            with log.open(encoding="utf8", errors="replace") as stream:
                while True:
                    check()
                    done = proc.poll() != None
                    for line in stream:
                        if line.startswith("MUUSIC done "):
                            return line[12:].strip()
                        if "MUUSIC " in line:
                            progress(line.split("MUUSIC ", 1)[1].strip())
                    if done:
                        raise ValueError(
                            "Render failed. " + log.read_text(errors="replace")[-360:]
                        )
                    time.sleep(0.4)
        finally:
            if proc.poll() == None:
                proc.terminate()
            proc.wait()


def convert():
    import av

    names = [
        n
        for n in (p.get("names") or [])
        if n and not any(c in n for c in "/\\:")
    ]
    if not names:
        raise ValueError("Select tracks to convert")
    fmt = p.get("format") or "mp3"
    codecs = {
        "mp3": ("libmp3lame", 44100, 320000),
        "opus": ("libopus", 48000, 192000),
        "flac": ("flac", 44100, None),
        "wav": ("pcm_s16le", 44100, None),
    }
    if fmt not in codecs:
        raise ValueError("Unsupported format: " + fmt)
    codec, rate, bitrate = codecs[fmt]
    dest = P(p["dest"])
    dest.mkdir(parents=True, exist_ok=True)
    meta = p.get("meta") or {}
    done = 0
    for n in names:
        src = library / n
        if not src.is_file():
            continue
        out = dest / (src.stem + "." + fmt)
        if out.resolve() == src.resolve():
            out = dest / (src.stem + " (converted)." + fmt)
        index=1
        while out.exists():
            index+=1
            out=dest/(src.stem+f" ({index})."+fmt)
        check()
        m = meta.get(n) or {}
        with av.open(str(src)) as inp:
            stream_in = inp.streams.audio[0]
            with av.open(str(out), "w", format="opus" if fmt == "opus" else fmt) as outp:
                tags = {
                    "title": str(m.get("title") or src.stem),
                    "artist": "BeatAura",
                    "album": "BeatAura",
                }
                for key in ("prompt", "lyrics", "model", "bpm", "key", "language"):
                    if m.get(key):
                        tags["comment" if key == "prompt" else key] = str(m[key])[:1500]
                outp.metadata.update(tags)
                stream = outp.add_stream(codec, rate=rate)
                stream.layout = "stereo"
                if bitrate: stream.bit_rate = bitrate
                resampler = av.AudioResampler(
                    format=stream.format.name, layout="stereo", rate=rate
                )
                for frame in inp.decode(stream_in):
                    check()
                    for oframe in resampler.resample(frame):
                        for packet in stream.encode(oframe):
                            outp.mux(packet)
                for oframe in resampler.resample(None):
                    for packet in stream.encode(oframe):
                        outp.mux(packet)
                for packet in stream.encode():
                    outp.mux(packet)
        done += 1
        progress(f"Converted {done} of {len(names)}")
    if not done:
        raise ValueError("No matching tracks found")
    return f"Converted {done} track{'s' if done != 1 else ''} to {fmt.upper()} in {dest}"


try:
    result = {
        "scan": specs,
        "install": install,
        "generate": generate,
        "download": download,
        "diagnose": diagnose,
        "convert": convert,
        "melody":melody,"llms":local_llm,"lyrics":local_llm,"stems":audio_tools,"edit":audio_tools,"setup_stems":setup_stems,
    }[p["action"]]()
    print(json.dumps(dict(result=result)))
except Exception as e:
    print(json.dumps(dict(error=str(e))))
