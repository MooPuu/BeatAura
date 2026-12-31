import sys, json, os, time
from pathlib import Path

base = Path.cwd()
payload = json.load(sys.stdin)
core, paths, graph = payload[:3]
out_dir = Path(payload[3]) if len(payload) > 3 else base / "library"
out_dir.mkdir(parents=True, exist_ok=True)
sys.path.insert(0, core)
os.environ["HF_HUB_OFFLINE"] = "1"
threads=int(payload[4]) if len(payload)>4 else 0
if threads:
    for name in ("OMP_NUM_THREADS","MKL_NUM_THREADS","OPENBLAS_NUM_THREADS"):
        os.environ[name]=str(threads)
import torch
if threads:
    torch.set_num_threads(threads)
    torch.set_num_interop_threads(1)
from comfy.cli_args import args

args.base_directory = str(base)
args.cpu = not torch.cuda.is_available()
if threads and not args.cpu:
    args.lowvram = True
import folder_paths

for kind, folder in paths:
    folder_paths.add_model_folder_path(kind, folder, is_default=True)
import nodes
from comfy_extras import (
    nodes_ace,
    nodes_yue2,
    nodes_minimax_music,
    nodes_audio,
    nodes_model_advanced,
)
import comfy.utils


started = time.time()
stage = "Preparing"
stage_started = started


def report(text):
    print("MUUSIC " + text, flush=True)


def update(value, total, *other, **kwargs):
    if total:
        report(
            "progress "
            + json.dumps(
                {
                    "stage": stage,
                    "step": value,
                    "total": total,
                    "elapsed": round(time.time() - stage_started, 1),
                }
            )
        )


comfy.utils.set_progress_bar_global_hook(update)
results = {}
with torch.inference_mode():
    for key, node in graph.items():
        kind = node["class_type"].replace("1.5", "15")
        stage = kind
        stage_started = time.time()
        report(kind)
        values = {
            k: results[v[0]][v[1]] if isinstance(v, list) else v
            for k, v in node["inputs"].items()
        }
        if kind == "LibraryAudio":
            import av
            import numpy as np
            path = (out_dir / values["name"]).resolve()
            if path.parent != out_dir.resolve():
                raise ValueError("Choose a library track")
            count = int(44100 * values["seconds"])
            frames = []
            total = 0
            with av.open(str(path)) as inp:
                res = av.AudioResampler(format="fltp",layout="stereo",rate=44100)
                for frame in inp.decode(audio=0):
                    for part in res.resample(frame):
                        frames.append(part.to_ndarray())
                        total += part.samples
                    if total >= count: break
            if not total: raise ValueError("Reference audio is empty")
            wave = np.concatenate(frames,axis=1)[:,:count]
            wave = np.pad(wave,((0,0),(0,max(0,count-total))))
            results[key] = (dict(waveform=torch.from_numpy(wave)[None],sample_rate=44100),)
        elif kind == "SaveAudioAdvanced":
            import av
            import numpy as np

            audio = values["audio"]
            rate = int(audio["sample_rate"])
            wave = audio["waveform"][0]
            # Both token generators round to whole frames. Enforce the user's
            # maximum before fades, normalization and reverse on the final PCM.
            if values.get("max_seconds") is not None:
                wave = wave[..., :max(1, round(rate * values["max_seconds"]))]
            samples = wave.detach().float().cpu().numpy().copy()
            settings = values.get("finishing", {})
            if settings.get("mono"):
                samples = samples.mean(axis=0, keepdims=True)
            if settings.get("reverse"):
                samples = np.ascontiguousarray(samples[:, ::-1])
            if settings.get("loopable"):
                overlap = min(round(rate * .05), samples.shape[1] // 4)
                if overlap > 1:
                    ramp = np.linspace(0, 1, overlap, dtype="float32")
                    seam = samples[:, -overlap:] * (1-ramp) + samples[:, :overlap] * ramp
                    samples = np.concatenate((samples[:, overlap:-overlap], seam), axis=1)
            for field, view in ([] if settings.get("loopable") else [("fadeIn", samples), ("fadeOut", samples[:, ::-1])]):
                seconds = min(30, max(0, float(settings.get(field) or 0)))
                length = min(round(seconds * rate), samples.shape[1])
                if length:
                    view[:, :length] *= np.linspace(0, 1, length, dtype="float32")
            if settings.get("normalize"):
                peak = max(abs(samples.min()), abs(samples.max()))
                if peak > 1e-6:
                    samples *= 0.95 / peak
            np.clip(samples, -1, 1, out=samples)
            fmt = values["format"]
            name = (
                values["filename_prefix"]
                + " - "
                + str(time.time_ns())
                + "."
                + fmt
            )
            with av.open(str(out_dir / name), "w", format=fmt) as out:
                stream = out.add_stream(
                    {"mp3": "libmp3lame", "opus": "libopus", "flac": "flac", "wav": "pcm_s16le"}[fmt],
                    rate=48000 if fmt == "opus" else rate,
                )
                stream.codec_context.layout = "mono" if settings.get("mono") else "stereo"
                if fmt in ("mp3", "opus"):
                    kbps = int(settings.get("bitrate") or 320)
                    if kbps not in (96, 128, 160, 192, 256, 320):
                        kbps = 320
                    if fmt == "opus" and settings.get("mono"):
                        kbps = min(kbps, 256)
                    stream.codec_context.bit_rate = kbps * 1000
                frame = av.AudioFrame.from_ndarray(
                    samples,
                    format="fltp",
                    layout="stereo" if len(samples) == 2 else "mono",
                )
                frame.sample_rate = rate
                for packet in stream.encode(frame):
                    out.mux(packet)
                for packet in stream.encode(None):
                    out.mux(packet)
            report("done " + name)
        elif kind in nodes.NODE_CLASS_MAPPINGS:
            obj = nodes.NODE_CLASS_MAPPINGS[kind]()
            results[key] = getattr(obj, obj.FUNCTION)(**values)
        else:
            cls = next(
                getattr(m, kind)
                for m in [
                    nodes_ace,
                    nodes_yue2,
                    nodes_minimax_music,
                    nodes_audio,
                    nodes_model_advanced,
                ]
                if hasattr(m, kind)
            )
            result = (
                cls().patch_aura(**values)
                if kind == "ModelSamplingAuraFlow"
                else cls.execute(**values)
            )
            results[key] = getattr(result, "result", result)
