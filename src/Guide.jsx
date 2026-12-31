import React, {useState} from "react";
import {ArrowRight, Check, Cpu, MagnifyingGlass, BookOpen} from "./icons";
import catalog from "./catalog.json";
import {stable} from "./Studio";
import "./guide.css";

const guides = [
  ["Tempo, key and arrangement", "16 min 40 s", "Use ACE-Step when tempo, key, meter or vocal language matter. For fine detail, compare XL SFT against XL Turbo with the same prompt. SFT takes more steps. Turbo is the faster starting point.",
   "Choose one all-in-one file, or a generator, both Qwen slots and the VAE. The small encoder reads your description, the second plans audio codes and the VAE turns the result into sound. BeatAura loads both encoders even with codes off."],
  ["Vocals and complete songs", "5 min", "My first choice for a complete vocal song. Describe the style, then the voice and how sections should evolve. Put the words and section tags in Lyrics. The song can finish early.",
   "Choose one DiT generator, one text encoder and the DAV decoder. The encoder plans the song from the caption and lyrics. The generator builds the sound and DAV decodes it. Tiled decode reduces peak memory."],
  ["Long songs and planning", "15 min", "For a long lyric-led arrangement, try YuE2 with Full planning. Melody gives the accompaniment more freedom. Turn planning off to skip the score stage. The lyrics and available context can shorten the result.",
   "One checkpoint contains the generator, text processing and audio decoder. Choose one precision. Start with INT8 for longer drafts and compare BF16 on a short excerpt before committing."],
  ["Fast song drafts", "10 min", "Try this for quick lyric or instrumental ideas. Generate ABC score lets the model plan notes first. ABC is a plain-text music notation. Loop depth controls repeated processing, which can take more time.",
   "This single INT8 checkpoint bundles the generator and encoder. BeatAura uses the private engine for Flash. No separate Qwen or T5 download is needed."],
  ["Instrumentals and remixes", "3 min", "A light starting point for instrumental beds and remixing a library track. Use the regular model for previews. For sung lyrics, choose a song model instead.",
   "Pick regular or Base plus T5Gemma. The checkpoint includes audio decoding. The shared encoder translates descriptions into instructions for the generator."],
  ["Music, ambience and effects", "5 min", "A larger generalist for layered scenes, instrumentals and reference remixes. Try it when Small misses detail. In SFX the editor limits this family to 30 seconds.",
   "Pick regular or Base plus T5Gemma. Medium uses larger weights than Small. If you have Small, its same T5Gemma file can serve both."],
  ["Short samples and loops", "47 s", "Use Open for one-shots, loops and texture experiments with a description or reference. Compare short takes before making a longer sample.",
   "The Open checkpoint pairs with T5 Base. T5Gemma belongs to Stable Audio 3 and cannot replace this encoder."],
  ["Foley and sound effects", "30 s", "Start here for a single impact, object movement or ambience. Describe the material, action, distance and room. Use Medium if the scene needs several layers.",
   "Choose Small SFX or Small SFX Base plus T5Gemma. This specialist uses the same text encoder as Stable Audio 3 Music and Medium."],
  ["Separate an existing track", "Source length", "UVR makes vocal and instrumental copies of a library track. Residual voice or instruments are possible. Play the track, then expand Trim, fade & separate.",
   "The ONNX file holds the separation model. Install stem separator in Library adds ONNX Runtime for CPU processing. This tool does not generate songs."],
];
const aio = "ace_step_1.5_turbo_aio.safetensors";
const stem = "UVR-MDX-NET-Inst_HQ_3.onnx";
const notes = {
  [aio]:"All-in-one Turbo bundles the parts for easy setup. Switch to split weights to choose encoders separately.",
  [stem]:"Instrument-focused separator. The same model provides both output stems.",
  "ace_1.5_vae":"Required audio decoder for every split ACE-Step configuration.",
  "qwen_0.6b_ace15":"Required first encoder. Reads the style and lyrics.",
  "qwen_1.7b_ace15":"Smaller second encoder. Saves memory during planning.",
  "qwen_4b_ace15":"Larger second encoder. Try it for complex descriptions when memory permits.",
  "t5gemma_b_b_ul2":"Shared Stable Audio 3 text encoder. Download once for all three variants.",
  "t5-base":"Text encoder specifically for Stable Audio Open.",
  "minimax_music3_dav":"Required decoder. Converts the generated representation to audio.",
  "minimax_music3_text_encoder_bf16":"Full encoder at high precision. Largest planning option.",
  "minimax_music3_text_encoder_pruned_bf16":"Reduced encoder at high precision. A middle ground on disk.",
  "minimax_music3_text_encoder_pruned_int8_convrot":"Compact encoder. First choice to reduce the memory needed for planning.",
  "minimax_music3_dit_fp32":"Highest numeric precision. Needs much more space with no guarantee of an audible gain over FP16.",
  "minimax_music3_dit_fp16":"Half precision. A practical quality choice with enough GPU memory.",
  "minimax_music3_dit_int8_convrot":"Compressed generator. Try this first on a smaller GPU.",
  "yue2_3b_bf16":"Higher precision. Uses about twice the storage of INT8.",
  "yue2_3b_int8_convrot":"Compressed checkpoint. Good for drafts and smaller memory budgets.",
  "ace_music_v1_flash_int8_convrot":"Compact song generator with built-in planning.",
  "stable-audio-open-1.0":"The original Open checkpoint for short audio. Uses a separate T5 encoder.",
  "acestep_v1.5_base":"Standard size, more sampling steps. Use to experiment with guidance and alternate settings.",
  "acestep_v1.5_turbo":"Fast standard-size generator for previews and lower memory use.",
  "acestep_v1.5_xl_base_bf16":"Larger foundation model for experiments with sampling and guidance.",
  "acestep_v1.5_xl_sft_bf16":"Fine-tuned for generation. Try this for richer detail if you can wait for more steps.",
  "acestep_v1.5_xl_turbo_bf16":"Larger generator with a short sampling schedule. A balance of detail and speed.",
};
function explain(n) {
  const key=n.replace(/\.safetensors$/,"");
  if (notes[n] || notes[key]) return notes[n] || notes[key];
  if (key.startsWith("stable_audio_3_")) return key.endsWith("_base")
    ? "Base is the pre-trained version for experimentation. BeatAura starts at 50 steps. More steps do not guarantee better sound."
    : "Optimized for direct generation. Start with the default eight steps before trying Base.";
  return "Part of the selected model.";
}

const goals = ["Vocals", "Detail", "Long songs", "Instrumental", "Foley"];
const sum = files => files.reduce((s,n)=>s+catalog[n].size,0);
const short = n => n.replace(/\.safetensors$/,"");
export function ModelGuide({sys, models, local, defaults, compatible, bytes, selected, open}) {
  const [goal, setGoal]=useState(0);
  const [choice, choose]=useState(selected ?? null);
  const labels=[...models,"Stable Audio 3 Small SFX","UVR Inst HQ 3"];
  const sfx=stable("small_sfx"), sfxBase=stable("small_sfx_base");
  const complete=files=>files.every(n=>sys.files[n]);
  const installed=[...local, [sfx,sfxBase].find(complete),sys.files[stem]?[stem]:null];
  const low=!sys.vram || sys.vram<=8192 || (sys.ram && sys.ram<16);
  const large=sys.vram>=23000 && sys.ram>=30;
  const compact=defaults(0).files.map((n,k)=>["acestep_v1.5_turbo.safetensors",n,"qwen_1.7b_ace15.safetensors",n][k]);
  const sets=guides.map((_,j)=>{
    if(installed[j]) return installed[j];
    if(j===7) return sfx;
    if(j===8) return [stem];
    const files=defaults(j).files;
    if(j===0 && low) return compact;
    if(j===1 && low) files[0]="minimax_music3_dit_int8_convrot.safetensors";
    return files;
  });
  const choices=[low?[2,3,0,1]:[1,0,2,3], low?[0,4,3]:[0,1,5], [2,3,0], low?[4,6,5]:[5,4,6], [7,5,6]][goal];
  const pick=choices.find(j=>installed[j] && (!low || sum(sets[j])<8*1073741824)) ?? choices[0];
  const j=choice ?? pick;
  const [use,limit,description,needs]=guides[j];
  const suggested=goal===1 && j===0 && large && !installed[0] ? ["acestep_v1.5_xl_sft_bf16.safetensors",...defaults(0).files.slice(1)] : sets[j];
  const missing = suggested.filter(n=>!sys.files[n]);
  const disk=sum(missing);
  const parts=j===8 ? [["Separator",[stem]]] : j===7
    ? [["Generator",[sfx[0],sfxBase[0]]],["Text encoder",[sfx[1]]]]
    : defaults(j).files.map((_,k)=>[
      [["Generator","First encoder","Planning encoder","Decoder"],["Generator","Text encoder","Decoder"],["Checkpoint"],["Checkpoint"]][j]?.[k] || ["Checkpoint","Text encoder"][k],
      Object.keys(catalog).filter(n=>compatible(j,k,n))
    ]);
  if(j===0) parts.unshift(["Single-file alternative",[aio]]);
  const status=k=>!installed[k]?"Setup needed":k===8?!sys.stemsReady?"Install separator":"Installed":sys.engine?"✓ Ready":"Needs engine";
  const memoryTip= !sys.vram ? "VRAM unknown. Try one short take with small weights." :
    low ? "Prefer INT8 or Small with tiled decoding. Start with one 8-second take." :
    large ? "Try XL SFT for detail. Preview a short section before a long render." :
    "Start with FP16 or Turbo and a short preview. Use tiled decoding for longer songs.";
  return <>
    <article className="rigCard">
      <h3><Cpu/>For this PC</h3>
      <p>{[sys.gpu,sys.vram && (sys.vram/1024).toFixed(1)+" GB VRAM",sys.ram && sys.ram+" GB RAM",sys.free && bytes(sys.free)+" free"].filter(Boolean).join(" · ") || "Waiting for hardware details"}</p>
      <div className="guideChips">{goals.map((g,k)=><button key={g} aria-pressed={goal===k} className={goal===k?"active":""} onClick={()=>{setGoal(k);choose(null)}}>{g}</button>)}</div>
      <div className="row"><b>{labels[pick]}</b><small>{installed[pick]?"Complete set on disk":"Suggested starting point"}</small>
        {pick!==j && <button onClick={()=>choose(null)}>Show recommendation</button>}</div>
      <p>{guides[pick][0]}. {memoryTip}</p>
      <details><summary>Quality, duration and hardware limits</summary>
        <p>For detailed production compare ACE-Step XL SFT with XL Turbo. For vocal arrangements try MiniMax. For long lyric-led songs try YuE2. ACE-Step has the longest duration control at 16 min 40 s. These are editor limits, not guarantees of coherent music for that long.</p>
        <p>These suggestions favor compatible sets already on disk. At 8 GB VRAM or less, or below 16 GB RAM, start small. Disk size is the total for the files, not a VRAM requirement. Longer tracks need more working memory. The engine needs roughly 10 GB of extra disk space during setup.</p>
        <p>INT8 reduces storage by rounding weights. ConvRot marks a converted variant. BF16 and FP16 keep more precision. FP32 costs much more memory. Base means the foundation model, SFT means fine-tuned, XL means larger, and Turbo targets fewer steps. Compare with the same prompt and seed.</p>
      </details>
    </article>
    <div className="guideGrid">
      <div className="modelList" role="group" aria-label="Compare models">
        {labels.map((name,k)=><button key={name} aria-pressed={k===j} className={k===j?"active":""} onClick={()=>choose(k)}>
          <b>{name}</b><small>{guides[k][0]}</small><span>{status(k)} · {bytes(sum(sets[k]))}</span>
        </button>)}
      </div>
      <article className="modelCard" key={j}>
        <div className="row"><h3>{labels[j]}</h3><em>{limit}</em></div>
        <p>{description}</p>
        <b>What it needs</b><p>{needs}</p>
        <div className="row"><b>{bytes(sum(suggested))} set</b><small>{disk ? bytes(disk)+" missing" : "All files detected"}</small></div>
        {sys.free!=null && disk+(sys.engine?0:10*1073741824)>sys.free && <small className="warn">Disk space is tight. Free space or choose another data folder before setup.</small>}
        <button onClick={()=>open(j,suggested)}>{j===8?"Open Library":j===7?"Choose in SFX":"Choose in Models"}<ArrowRight/></button>
        {parts.map(([title,files])=><div key={title} className="guidePart">
          <b>{title}</b>
          {files.map(n=><div key={n} title={sys.files[n] || n}>
            <div className="row"><span>{sys.files[n] && <Check/>}{short(n)}</span><b>{bytes(catalog[n].size)}</b></div>
            <p>{suggested.includes(n) && <strong>In this set · </strong>}{explain(n)}</p>
          </div>)}
        </div>)}
      </article>
    </div>
  </>;
}

const chapters = [
  ["Shortcuts and history","Music",
    "Press Ctrl + K to find a tab, track or music model. Press ? for shortcuts. Ctrl + Enter submits Music or SFX. Space starts or pauses playback. Left and right seek five seconds. M toggles mute.",
    "Use the two arrows by the page title to step through recent draft changes. In Style Studio, choose Songs for vocals, Music for instrumentals, OST for screen scores, Games for looping themes or Ambient for soundscapes. Each mood button offers 30 full drafts. Search by genre, instrument or language. Surprise me picks from the current results. Undo mood restores your previous draft. Add genres or styles with + and remove layers with ×. Adjust influence or try a mashup preset. Use dice for one setting or Randomize all for a new combination. Choose a singing language and optional second language, then add matching lyrics in Music. Name and save the blend and grid. Load it from Quick Style Preset in Music.",
    "Pause queue holds waiting jobs until you resume. A running take continues. Keep seed repeats one seed across takes. Increment seed advances it. Reuse settings in Library restores the recorded seed and model. Keep each .beataura.json recipe beside its track."],
  ["Motion and video backgrounds","Visualizer",
    "Skylook turns your view on the beat. In Style, choose Tour, hold a direction or adjust the field of view. Open Looks → Starflight for a dark star field, or choose Starflight in Style to keep your center and text. Bass moves the camera forward, hits change direction and treble banks the view. Adjust pan, bank and forward motion separately. Use Spectrum overlay for a ring or bars. Stars hold still when the camera stops. Use Particles → Star trails for an independent layer. Journey alternates between sweeping, spiraling and flying forward. Bass response stretches the trails. Search the 101 Looks by name or effect. Filter by collection and try a scene overlay in Backdrop. Randomize targets Colors in Looks or the current visual panel. Choose All visuals from the dropdown for a full mix. Your words, media, EQ and export settings stay intact. Undo takes you back one roll. Save combinations under Looks → My designs. Choose an effect and switch direction, rotation, color or bass response on separately. The angle controls travel and Spin rotates the entire field. Style lets you choose a shape and sync glow to bass, mids, treble or the whole spectrum. Center controls the frame finish, logo size and pulse. Backdrop loops a GIF or muted video to the soundtrack. Reattach moving backgrounds after restarting or opening a project.",
    "Choose a ratio, quality and FPS. Include thumbnail saves a PNG beside your video using a strong bass frame. Existing PNGs are protected. A high frame rate and 4K resolution need more time and memory."],
  ["Loops, playlists and comparison","SFX",
    "Generate loopable overlaps up to 50 milliseconds at the boundary and ignores fades. This slightly shortens the sound. Use Loop preview to listen for clicks. WAV and FLAC avoid encoder padding.",
    "In Library, use Select to add tracks to a named playlist. Set A and play a second track to compare. A/B changes tracks at the same time position. The player reduces the louder take using an approximate average level."],
  ["First run and setup","Models",
    "Open Settings → Models & runtime and let the first scan finish. BeatAura looks in its own folder, your added locations, ComfyUI and Downloads. It continues searching mounted local drives in the background. Stop drive scan leaves the quick results in place.",
    "Choose a model. Install engine adds the private Python environment, PyTorch and audio tools. Allow roughly 10 GB plus any missing weights. Download fetches only missing files. Cancel download keeps partial data. Click Download again to resume and verify it before use. Keep the app open until it finishes.",
    "A check means the files were detected and the engine is installed. Music lists complete sets. Models lists the whole catalog. The player, library and video designer can work before generation setup."],
  ["Finding models and choosing weights","Model guide",
    "A weight is a file containing part or all of a trained model. The model guide compares choices by task. Check the required slots, sizes, available disk space and your GPU memory. A larger file alone does not predict better sound.",
    "Choose in Models selects a configuration without downloading it. Pick one file in each slot, or use ACE-Step All-in-one Turbo. A check beside a file means it was found. The size in the menu is for that file. Set totals include shared files and Download counts only missing ones.",
    "External weights run in place. Use Add folder for a custom path or Scan all drives after connecting a drive. Optional copy duplicates weights into BeatAura and verifies them. Keep external drives connected during generation. Select trusted model files only."],
  ["Make your first track","Music",
    "Choose a ready model. For a quick ACE-Step test, turn Instrumental on, set Duration to 8 seconds, choose one take and turn Generate audio codes off. Leave advanced controls at their defaults.",
    "Describe the genre, mood, instruments, pace and voice. Use the genre buttons to add tags. Inspire me replaces the description with an example. Give the track a name and choose FLAC or WAV for editing.",
    "Press Generate music. Follow the job in Queue, then open Library to compare takes or save a copy. For a longer version reuse the settings and increase the length. A maximum is a ceiling and the model can finish earlier."],
  ["Vocals, lyrics and song structure","Music",
    "Turn Instrumental off. Put the words to be sung in Lyrics and use [Verse], [Chorus], [Bridge] and [Outro] on separate lines. Put voice, language and production directions in the description. Switching Instrumental on temporarily replaces lyrics with section tags.",
    "ACE-Step offers tempo in beats per minute, key, beats per bar and language. For MiniMax describe the overall style, vocal delivery and arrangement in Caption. For YuE2 choose Full for melody and chords, Melody for a lighter plan or disable ABC planning to skip it.",
    "The optional lyrics assistant needs Ollama running on this PC with a local text model. Review its suggestion before applying. Stable Audio models use an audio description and reference instead of a dedicated lyrics box."],
  ["Seeds, sampling and advanced controls","Music",
    "A seed sets the random starting point. Disable Random seed and keep the same seed to compare one change at a time. Takes queues up to eight variations with consecutive seeds. Hardware or software changes can affect repeatability.",
    "Steps controls how many refinement passes run. CFG controls how strongly the description guides them. High guidance can introduce harshness. Sampler chooses the method and Scheduler distributes the passes. Start with the model defaults. Denoise controls how much a reference can change.",
    "Temperature affects variety. Top K limits the number of choices and Top P keeps the likeliest choices up to a probability threshold. Repetition penalty discourages repeated tokens. Start with small changes.",
    "ACE-Step Shift changes how effort is distributed through sampling. Planner CFG guides audio codes separately. Tiled decode processes audio in pieces to reduce memory use. Reset parameters restores the model defaults. Only applicable controls appear for each model."],
  ["SFX, ambience and Foley","SFX",
    "Choose a sound preset and a sound engine. Small SFX is specialized for effects. Medium also suits ambient layers. Set seconds and takes, then describe one action and its surface or material.",
    "Use distance, space and motion to place the sound. Expand Sound details & layers for timing, intensity, texture, decay and background. Timing and loops are approximate. Leave space at the end for the sound to fade.",
    "For a variation, select a library reference. Lower remix strength keeps more of the original and higher values permit larger changes. If the reference disappeared, clear or replace it. Download missing files when prompted, then generate."],
  ["Speech, transcription and narration","Speech",
    "Choose Speech to text for recordings or Text to speech for narration. Select a weight and click Download. The first install includes the private runtime. For CPU use, try TinyASR for a language pack, Whisper for translation or Piper for narration.",
    "Import audio or select a Library track. Set the language or use Auto. Cohere supports clean and verbatim output. Select a language for word timings. Click a timestamp to listen. Save edited text as TXT or export the original timings as subtitles.",
    "For narration, type a script or send a transcript to TTS. Choose a Piper voice or a Qwen3 voice. Generate speech saves a WAV in Library. The larger Qwen3 and Cohere weights offer CPU and NVIDIA CUDA options."],
  ["Style Studio and reference remix","Style Studio",
    "Add one or more styles and genres and adjust their influence. Set the mood, song type, lead instrument, tempo and scale. Edit the 16 steps and leave rests for breathing room. Preview the pattern before sending it.",
    "Send to Music transfers a description. Use as audio reference writes a WAV reference to your library and chooses a compatible Stable Audio model. The engine is required for this step.",
    "You can also play any library track and choose Remix. Select the reference, adjust strength and describe which parts to change. If available, use Negative prompt to describe unwanted sounds."],
  ["Queue, playback and comparisons","Library",
    "Open Queue to reorder waiting jobs, cancel work or clear finished entries. Keep BeatAura open while rendering. Interrupted jobs may need to be retried. Add to queue captures the settings when you submit.",
    "Click the waveform to seek. Previous and Next switch tracks. Use shuffle, repeat, mute and volume beside the player. Outside form controls, Space plays or pauses, the left and right arrows seek five seconds and M toggles mute.",
    "Play a track, choose Set A, then play a second track. Swap A / B switches at the same time position. Expand a generated track and choose Reuse settings to restore its actual seed and controls."],
  ["Library, audio editing and stems","Library",
    "Import audio or drag a supported file into Library. Search by name, sort, filter by format and mark favorites. Use the folder icon to locate a track or Save as to keep another copy. Select several tracks to convert or export them together.",
    "Play a track to see Trim, fade & separate. Set Start and End in seconds and short fades to soften cuts. Save an edit to create a copy. Normalize changes peak level and does not equalize perceived loudness.",
    "Install stem separator adds the UVR model and ONNX Runtime. Separate vocals & instruments makes two FLAC copies. Keep the original for comparison. Back up important tracks before deleting them."],
  ["Export formats and audio finishing","Preferences",
    "Use WAV for uncompressed editing or FLAC for lossless storage. MP3 and Opus reduce file size. Higher bitrates usually preserve more detail. Mono Opus tops out at 256 kbps.",
    "Reverse flips playback direction. Mono combines both channels. Fades ease the beginning and end. Peak normalization sets the highest level. These options apply to new takes.",
    "Preferences sets the default format for new music, accent color, always-on-top behavior, notifications, playback, resume, automatic model selection and deletion prompts. Reset preferences returns these choices to defaults."],
  ["Visualizer, logos and video export","Visualizer",
    "Open Track to select a library track or Import your music. Open Export to choose an output size. Start with a design preset. Pick a background, then add a logo image or build a centerpiece using the built-in shapes and text. Choose a visualizer and adjust its color, size and motion while the song plays.",
    "Choose landscape for YouTube, portrait for TikTok or Shorts, or square for posts. Use custom dimensions when needed. Reframe the background and check that text stays inside the preview. The five-band EQ affects the preview and exported soundtrack. Lower boosts if peaks distort.",
    "Save a look under My designs to reuse it. Designs leave existing images in place. Save a project to keep artwork. Choose 30 FPS for a first export. Try 60 FPS for smoother motion or reduce the size if encoding struggles.",
    "Export video renders the entire track. Choose MP4 when supported or WebM as an alternative. Muting the player does not mute the exported soundtrack. Keep the app open through completion."],
  ["Projects, presets and backups","Music",
    "Use the bookmark to save a music preset. Load it from Presets to restore that draft. Open Project artwork & versions to add cover art and revisit renders.",
    "Save project creates a .beataura file with settings, Style Studio, SFX, artwork and video design. Keep the file under 8 MB and cover art under 3 MB. Open restores it. Audio and model weights are separate.",
    "Before moving PCs, save the project and use Export zip in Library. Keep track filenames consistent so references can be found. Copy images separately if needed. Clear project links removes draft links and artwork."],
  ["Folders, disk space and removal","Storage",
    "Settings → Folders opens the engine, installed model categories, dependencies, data folder and library in Explorer. A portable package keeps new data in BeatAura beside the EXE. Existing data locations can differ.",
    "Changing the music library switches where tracks are stored. Copy tracks brings previous audio across. Changing the data folder copies app data to an empty folder. Check free space and wait for the reload before moving anything else.",
    "Clear cache removes setup archives and cached Python code. Clear logs removes setup and engine logs. Remove generation engine keeps models and library audio. To generate again, reinstall the runtime.",
    "Delete models lists BeatAura-managed files only. Review the names and total before confirming. Removing a shared encoder can disable several models. External files stay protected and may be rediscovered during scanning."],
  ["Troubleshooting and diagnostics","Engine & checks",
    "If no model appears, open Models and inspect every slot. Rescan after a download or use Add folder. Incomplete files, renamed weights or a missing encoder can prevent a complete set from appearing. Retry interrupted downloads.",
    "If a render runs out of memory, close other GPU-heavy apps. Try one shorter take, enable Tiled decode and use Memory saver or smaller weights. Check live RAM and VRAM in Overview. The green portion represents BeatAura, including its workers. GPU load uses the busiest engine.",
    "For installation errors, check drive space and folder permissions. Run diagnostics to check Python, PyTorch, GPU support and weights. Read Setup log for installation problems or Engine log in Storage for render failures. Copy report includes local paths, so review it before sharing."],
];

export function Manual({settings,go}) {
  const [query,search]=useState("");
  const terms=query.toLowerCase().trim().split(/\s+/);
  const matches=chapters.filter(c=>terms.every(t=>c.join(" ").toLowerCase().includes(t)));
  return <>
    <label className="manualSearch"><MagnifyingGlass/>
      <input type="search" aria-label="Search the user manual" value={query} onChange={e=>search(e.target.value)} placeholder="Search for a topic, setting or problem…"/>
      <small>{matches.length} topics</small>
    </label>
    {!matches.length && <article>No matching topics.<button onClick={()=>search("")}>Clear search</button></article>}
    <div className="manualTopics" key={query}>
      {matches.map(([title,destination,...text],k)=>
        <details key={title} open={k===0} name="manual-topic">
          <summary>{title}</summary>
          {text.map(line=><p key={line}>{line}</p>)}
          <button onClick={()=>["Models","Music","SFX","Speech","Library","Style Studio","Visualizer"].includes(destination) ? go(destination) : settings(destination)}>
            <BookOpen/>Open {destination}<ArrowRight/>
          </button>
        </details>)}
    </div>
  </>;
}
