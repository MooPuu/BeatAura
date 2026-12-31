# BeatAura

Open **BeatAura.exe** on Windows x64. The desktop shell uses Rust, Tauri and WebView2. Generation runs in a private Python environment. The player and library work before setup.

BeatAura is a local creative studio for music, sound effects, speech, and audio-reactive videos. It includes model downloads and discovery, a library and player, Style Studio, a visualizer with video export, and speech transcription and synthesis. Windows hardware profiles adjust resource use automatically and can be changed in Settings.

Install with the Windows setup executable or MSI, or extract the portable ZIP and run BeatAura.exe beside portable.txt. Model weights and runtimes are downloaded in the app when selected. Individual models have their own licenses and hardware requirements.

To build from source, install Node.js, Rust and the Windows prerequisites for Tauri 2. Run `npm install` followed by `npm run bundle`. The installers are produced in `src-tauri/target/release/bundle`.

## BeatAura 0.4.3

In Models & runtime, choose **Use compatible file** beside a music model component to attach your own safetensors weight. Choose the engine and component that match the file. The selected engine validates and loads the weight at generation time.

In Speech, choose the matching engine and **Use existing model folder** to use local Piper, faster-whisper, Cohere or Qwen weights. BeatAura checks for the expected model files and installs the required runtime when needed. Model architectures need an implemented engine adapter.

BeatAura code is released under the MIT License. Components and model weights have separate terms. See [third-party notices](THIRD_PARTY_NOTICES.md).

## BeatAura 0.4.1

The Speech catalog includes additional Arabic and multilingual voices. Tiny Voca has eight Arabic voices and automatic diacritization. Nabra offers INT4, INT8 and FP16 Arabic weights. Piper includes multiple voice sizes and languages.

Settings → Preferences selects a performance profile automatically from detected RAM and GPU memory. You can choose a profile manually. Laptop profiles reduce preview resolution, thread use and default draft duration. Export settings stay adjustable.

## BeatAura 0.4.0

Speech supports local transcription and text-to-speech. Choose a model and download its weights and private runtime. Select a recording from Library or import audio. Click timed words to hear that passage. Export TXT, JSON, or timed SRT and WebVTT. Send edited text to TTS or enter a script. Narration is saved as WAV in Library.

The speech catalog includes 38 [TinyASR](https://huggingface.co/TelegramMessenger/TinyASR) language packs, six [Whisper](https://github.com/SYSTRAN/faster-whisper) weights, [Cohere Transcribe 2](https://huggingface.co/CohereLabs/cohere-transcribe-2.0) and [Nano](https://huggingface.co/CohereLabs/cohere-transcribe-2.0-nano), two [Qwen3 ASR](https://huggingface.co/Qwen/Qwen3-ASR-1.7B) weights, eight [Piper](https://huggingface.co/rhasspy/piper-voices) voices and two [Qwen3 TTS](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice) weights. TinyASR runs its upstream GPL-3.0-or-later WebAssembly binary as a separate process. [Source](https://github.com/dkaraush/tinyasr/tree/39021c5372df3d311c9968583c60331e03ab097b). Check the individual voice licenses for redistribution.

Speech weights are in models/speech and runtimes in engine/speech. Download sizes cover the model files. Allow additional disk space for Python, dependencies and PyTorch. CPU options work without CUDA. The CUDA option uses PyTorch cu128. ACE Music Flash is under Music. [ZONOS3-Small](https://huggingface.co/Zyphra/ZONOS3-Small) and [Fish Realtime1-Mini-Thinker](https://huggingface.co/fishaudio/realtime1-mini-thinker) are compatibility notes only.

## BeatAura 0.3.5

Style Studio has 150 editable mood presets. Each collection has its own button and 30 choices.

- **Songs** includes solo vocals, duets and multilingual arrangements.
- **Music** creates instrumental tracks across acoustic and electronic genres.
- **OST** builds film and TV score cues.
- **Games** suggests loopable themes for different scenes. Check loop points after generation.
- **Ambient** creates slow soundscapes.

Search within a collection by mood, genre, lead instrument or language. Surprise me picks from the matching results. Undo mood restores your previous draft.

## BeatAura 0.3.4

Open **Style Studio → Moods** to choose from 30 editable arrangements. The 12 spotlight choices draw on [Spotify Wrapped 2026](https://newsroom.spotify.com/2026-12-02/2026-wrapped-top-artists-songs-albums-podcasts-audiobooks/) and [Songs of Summer 2026](https://newsroom.spotify.com/2026-09-03/songs-of-summer-reveal/). The other 18 draw on broader trends across [Spotify’s 2018 roundup](https://newsroom.spotify.com/2018-12-04/the-top-songs-artists-playlists-and-podcasts-of-2018/), [its April 2026 streaming retrospective](https://newsroom.spotify.com/2026-04-23/spotify-20-most-streamed-music-podcasts-audiobooks/) and [IFPI’s global charts](https://www.ifpi.org/our-industry/global-charts/). Mood names, arrangements and scale-based grids are original editorial choices. Undo mood restores the previous draft. Use the Arrangement mood field to adjust just the description.

## BeatAura 0.3.3

Skylook turns the camera in place with the beat. In Style, choose Tour or hold a direction and adjust the field of view.

Visualizer includes 101 Looks. Search by name or effect, filter by collection, or combine a preset with a scene overlay under Backdrop. Randomize defaults to Colors in Looks. In Style, Particles, Center, Text and Backdrop it targets that panel. Use the dropdown to switch targets or choose All visuals. Undo reverses the last roll.

## BeatAura 0.3.2

**Visualizer → Looks → Starflight** opens a navy star field without a center mark. Use **Style → Starflight** to add a first-person star camera to your composition. Bass pushes forward, transients steer, and treble banks the view. Adjust each axis independently or use Flight deck for a center logo and reactive spectrum. The stars stay fixed in space and leave short trails only during camera moves. **Particles → Star trails** adds an independent decorative layer. Choose Journey for changing motion, Warp for forward travel, Spiral for orbiting stars or Sweep for directional movement. Adjust trail length, twist, color and bass response.

Randomize changes visual settings and preserves your attachments, text, soundtrack, EQ and export settings. Undo restores the previous visual combination. Save a look from My designs.

## BeatAura 0.3.1

Use the right-side Visualizer buttons to choose a Track, change Looks, edit Particles, and Export. Each particle control can be enabled independently. Direction changes travel and rotation turns the field. Export and preview use the same timeline. MP4 and WebM previews use continuous muted playback, with a smaller preview canvas for high-resolution designs. Output uses the selected full resolution. The preview follows your soundtrack when one is loaded. Press Play to start it.

Choose **Ring → Glow → Sync glow to music** to select bass, mids, treble or the full spectrum. Ring shape works with Orbit, Dots, Petals, Ribbon and Radar. **Center → Frame finish** includes Chrome, Brass, Holographic, Glass, Double rim and Wireframe. Backdrop supports speed, color, reactive tint, mirror and vignette controls.

In Style Studio, choose Genre or Style and type a custom layer or pick a suggestion. Click + to add it. Use the dice to vary individual options or Randomize all to vary the mix and grid. Influence percentages and bilingual vocals are prompt suggestions. Use a vocal model and provide lyrics in the intended languages. ACE-Step also receives the primary language code.

## BeatAura 0.3.0

Press **Ctrl + K** for navigation and **?** for shortcuts. Open **Settings → Models & runtime** to install or select models. **Settings → User manual** covers setup, shortcuts, loops, playlists, themes and video export.

- Use **Style Studio** to save, duplicate and edit genre blends and grids. Load them in Music under Quick Style Preset.
- **Visualizer** loops silent GIF, MP4 or WebM backgrounds. Attach them again after reopening a project. The optional PNG thumbnail is saved beside the video. Choose a fresh filename to avoid a thumbnail collision.
- **Generate loopable** overlaps up to 50 ms of SFX audio and skips fades. Use Loop preview to check the join.
- BeatAura writes a .beataura.json recipe next to new renders. It can include prompts and lyrics. Include it when moving a project and review it before sharing.
- Older .muusic projects remain readable. External models can be used in place.

## Studio features

- **Visualizer** works without the Python runtime. Choose **Import your music** for MP3, WAV, FLAC, OGG, Opus or M4A audio supported by WebView2. BeatAura copies the file into the library. Alternatively, select an existing track. The player seeks and previews the same track used for export.
- Pick one of thirteen complete designs or combine ring, particle, logo and typography presets. Use your own PNG, WebP or JPEG for a background or logo. Adjust motion, color, scale, text, image cropping and a five-band EQ. In **My designs**, save up to 50 styles, then select one to rename, duplicate, update or delete it. Styles keep settings and leave your current images in place. **Music → Save project** includes design images up to the project size limit.
- **Export video** renders the entire track at 24, 30 or 60 fps, in landscape, square or portrait. The canvas menu includes 20 presets covering YouTube up to 4K, Shorts, TikTok, Reels, square posts, classic and cinema formats. Custom sizes round each side to an even number from 240 to 3840 pixels. Large exports depend on encoder and GPU support. Pan and zoom the background to reframe it for portrait video. Supported Windows encoders produce H.264/AAC MP4. WebM uses VP9/Opus and is the fallback. The video is written locally. The player volume and mute setting do not reduce the exported audio. Lower EQ boosts if you hear clipping.
- **Style Studio** blends one or more genre and style descriptions with a song type, mood, instrument, tempo, key and 16-step melody. Use the synth preview to audition notes. Send to Music transfers a text description. Use as audio reference writes four repetitions of the motif to the library as a WAV and selects a Stable Audio model. Remix strength governs how far the output can depart from the reference.
- **SFX** has 18 sound presets. Expand Sound details & layers for material, intensity, timing, texture, decay, character and a background description. Reference audio uses a library track and remix strength. Advanced settings include sampling, scheduling and tiled decoding. Small SFX and Small SFX Base specialize in effects. Medium, Medium Base and Open are general audio alternatives. Missing weights download on request. Source descriptions and genre percentages are prompt guidance, not a guarantee about the resulting audio.
- **Music** supports ACE Music Flash, Stable Audio 3 Small Music and Medium, Stable Audio Open 1.0, ACE-Step 1.5, MiniMax Music 3 and YuE2. Choose a model and open Models to change weights. Music lists only complete local model sets. A checkmark means the runtime and all required files were detected. Rescan after adding weights. Manage models opens the full catalog and folder settings. In Settings, you can disable automatic model selection, show active weight filenames, or adjust playback resume and auto-next. Use Memory saver for lighter options. Profiles on GPUs reporting 8 GB VRAM or less favor shorter previews and tiled decoding. The Takes field queues up to eight consecutive seeds.
- **Lyrics assistant** connects to an optional local Ollama service on 127.0.0.1:11434. Start Ollama and install a local text model first. Generated text is previewed before replacement.
- **Library** provides a waveform, A/B switching at the same playback position, reference remix, trimming, fades, normalization and two-stem separation. Play a track to see the tools. Install the optional UVR separator from the trim panel. The original file stays intact. Select multiple tracks to convert or ZIP them. Use matching filenames with care when switching libraries.
- **Audio finishing** in Music and SFX applies reverse, fades, mono and peak normalization to new takes. Choose WAV, FLAC, MP3 or Opus. MP3 and stereo Opus offer 96–320 kbps. Mono Opus supports up to 256 kbps.
- **Projects** save the current draft, mixer, SFX settings, video design, artwork and links to rendered versions. A .beataura file is limited to 8 MB. Audio stays in your library. Export the tracks separately when moving to another PC.

The extra weight sources are [ACE Music Flash](https://huggingface.co/Comfy-Org/ACE-Music-V1-Flash), [Stable Audio 3](https://huggingface.co/Comfy-Org/stable-audio-3), [Stable Audio Open](https://huggingface.co/Comfy-Org/stable-audio-open-1.0), [T5](https://huggingface.co/ComfyUI-Wiki/t5-base) and [UVR Inst HQ 3](https://huggingface.co/lissette/uvr/blob/main/MDX-Net/UVR-MDX-NET-Inst_HQ_3.onnx). Video rendering uses Mediabunny and fft.js. Check upstream terms before commercial use or distribution.

**Settings → Model guide** compares weights, complete set sizes, missing downloads, maximum editor lengths and task-specific recommendations for the detected PC. **Settings → User manual** provides searchable instructions and direct shortcuts.

## First run

1. Open Settings → Models & runtime and choose **Install engine**. Setup fetches a verified uv archive, Python 3.13, CUDA 13 or CPU PyTorch, audio dependencies and a pinned source archive containing the inference modules. Allow 10 GB of free space plus space for any missing weights. The first installation can take several minutes.
2. Select a model. Check the status next to each component. Use **Add folder** for an existing model directory or **Download** for only the missing files. Downloads resume when selected again. Downloaded weights are checked against SHA-256 digests. Local files are matched by name and byte size. Only point the app at trusted sources.
3. Choose Music. Try an 8-second ACE-Step instrumental with audio codes off for a quick test. For vocals, enter lyrics under sections such as [Verse] and [Chorus]. MiniMax and YuE2 may end early. Long renders use more memory.
4. Select a library track to play it. Use the download icon to save another copy. Reuse settings restores the actual seed from a generated track.

**Settings → Overview** shows BeatAura and PC readings about every two seconds while the tab is visible. CPU is a share of system time. RAM is the combined working set of the app and its child processes and can include shared pages. GPU uses the busiest Windows GPU engine. VRAM is dedicated memory across adapters. Missing driver counters appear as unavailable. Storage counts local files and library audio, excluding external model folders.

**Settings → Folders** opens the application, engine, Python environment, dependencies, model categories and library in Explorer. Existing ComfyUI models work directly. The optional copy buttons duplicate files only when requested and verify their checksums. Originals remain in place. **Settings → Storage → Delete models** removes only selected catalog files in BeatAura’s own model folders after review and confirmation.

**Models** searches BeatAura, added folders, ComfyUI locations, Downloads and the Hugging Face cache first. A cancellable background search looks for catalog filenames on mounted fixed and removable drives. It skips protected, offline and linked folders and system or dependency directories. Use **Add folder** for network shares or unusual locations. Run **Scan all drives** after connecting a new drive. The engine is required for generation. **Download** retrieves missing weights through Windows curl, even before engine setup. **Cancel download** preserves partial files. Download again to resume. A SHA-256 check runs before installation.

The queue persists across restarts (interrupted jobs are marked). Closing the app cancels active generation. Keep it open during installation.

In the Library, use search, sort, format filters, favorites, multi-select bulk actions, inline rename, save-as copy, "Show in folder", expandable track details, drag-and-drop import, and **Export zip** to archive the whole library. Rendering shows a live progress bar with stage and ETA in the busy notice and queue panel; notifications appear as dismissible toasts. The player remembers volume, mute, shuffle, and per-track position, and supports Space (play/pause), ←/→ (seek 5 s), and M (mute). Turning on Instrumental fills the lyrics box with the five section tags `[Intro]`, `[Verse]`, `[Chorus]`, `[Bridge]`, `[Outro]` (still editable; previous lyrics come back when turned off) so instrumental tracks render correctly.

## Engineering notes

Run `npm ci`, then `npm run bundle` (runs Vite, compiles the release binary and builds
the MSI + NSIS setup). Outputs land in `src-tauri\target\release\bundle\`; copies of the
three artifacts live in `release\` (MSI, `-setup.exe`, portable zip). The MSI and EXE installers are per-user and default to a writable installation folder. Fresh installations store models, engine, library and the settings profile there. Extract the portable ZIP with portable.txt and launch the EXE to create a BeatAura directory next to it. The private Python build, packages, inference source, setup tools and logs live under the engine folder. Windows supplies WebView2. Optional Ollama installations and externally referenced weights remain independent.

Previous portable data folders and existing unmarked AppData installations remain usable. MUUSIC_HOME overrides the default location. If the application folder is read-only, use a writable copy or the AppData fallback.

The process uses Python model classes from [Comfy-Org's inference source](https://github.com/Comfy-Org/ComfyUI/tree/2fc215745ef863d513117bf581df75c3a3053106) under its upstream license. It does not start a server, load custom nodes, require an installed ComfyUI app, or change an existing installation. It does rely on those upstream model implementations. The runtime archive includes their source and license. The app launches a fresh inference worker per job to release VRAM between generations.

Weight locations and hashes come from [ACE-Step](https://huggingface.co/Comfy-Org/ACE-Step-1.5), [MiniMax](https://huggingface.co/Comfy-Org/MiniMax-Music-3) and [YuE2](https://huggingface.co/Comfy-Org/YuE2). Review their licenses before distributing models or commercial work. The switch comes from [Liquid Glass UI](https://liquidglass.onemorethink.dev/docs) with UI SDK. The interface uses MIT-licensed Phosphor duotone SVG icons.


## Storage maintenance

Open **Settings → Storage** after all jobs finish. **Clear cache** removes cached Python bytecode and setup archives from the private runtime. It leaves logs, model downloads and your library in place. **Clear logs** is separate.

**Remove generation engine** asks for confirmation before removing the private environment, generation code and local setup tools. Models, projects, the music library, preferences and shared installations stay on disk. Reinstall through **Models → Install runtime** and rescan to use the existing weights again. Linked runtime folders are protected.
