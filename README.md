# BeatAura

**A local creative studio for music, sound effects, speech, and audio-reactive video on Windows.**

[Website](https://moopuu.github.io/BeatAura/) · [Download for Windows](https://github.com/MooPuu/BeatAura/releases/latest) · [Report an issue](https://github.com/MooPuu/BeatAura/issues) · [Release history](RELEASE_HISTORY.md)

![BeatAura Visualizer showing a reactive ring and selectable looks](docs/assets/visualizer.png)

BeatAura brings generation, editing and presentation into a single desktop workspace. Start with a prompt, blend a style, create or import audio, and turn it into a visualizer video.

## Explore the studio

- **Music:** Create tracks with supported local models, prompts, lyrics and configurable generation settings.
- **SFX & Foley:** Design sound effects with dedicated prompts, presets, reference audio and finishing controls.
- **Speech:** Transcribe recordings or synthesize speech using supported local engines and voices.
- **Style Studio:** Combine genre and style layers, explore 150 editable mood presets, and sketch a melody.
- **Visualizer:** Combine your own audio, artwork and backgrounds with reactive effects, 101 looks and video export.
- **Library & player:** Organize, play and work with your audio from one place.
- **Models & runtime:** Download selected components in the app or reuse compatible files already on your computer, including compatible ComfyUI models.

![BeatAura Style Studio showing genre blending and arrangement controls](docs/assets/style-studio.png)

## Get started

1. Download the setup executable, MSI, or portable package from [the latest release](https://github.com/MooPuu/BeatAura/releases/latest). For the portable edition, extract the ZIP and run `BeatAura.exe` beside `portable.txt`.
2. Open **Settings → Models & runtime** to download the components you need or point the app to compatible existing model files. Speech has its own model and runtime controls.
3. Choose a model, enter a prompt, and create. Find detailed instructions in **Settings → User manual**.

The app is independent of ComfyUI. Models must match an implemented engine and component: a compatible file is not automatically interchangeable with every model. Models and runtimes are downloaded separately and have their own licenses and hardware requirements.

## Requirements

BeatAura targets Windows x64 and uses WebView2. Generation uses a private Python environment. Hardware and disk requirements vary substantially by engine, model, weight, duration and settings. BeatAura detects hardware and offers adjustable performance profiles; some engines offer CPU options, but large models may be slow or may not fit on lower-memory computers. The player, library and visualizer can be used before setting up the generation runtime.

## Build from source

Install Node.js, Rust and the [Tauri 2 Windows prerequisites](https://v2.tauri.app/start/prerequisites/). From the project root:

```powershell
npm install
npm run bundle
```

The installers are produced in `src-tauri/target/release/bundle`. See [detailed release notes](RELEASE_HISTORY.md) for supported models, options and known limitations.

## License

BeatAura source is available under the [MIT License](LICENSE). Third-party components, model weights and voices have separate terms; see [third-party notices](THIRD_PARTY_NOTICES.md) and each model's license.
