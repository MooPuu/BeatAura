import beatAuraMark from "./assets/beataura-mark.svg";
import {performanceProfile,laptopDraft} from "./Performance";
import {Speech} from "./Speech";
import speechCatalog from "./speech.json";
import React, { useState as state, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  AudioLines,
  Layers,
  Library,
  Monitor,
  SlidersHorizontal,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Repeat,
  Heart,
  Download,
  FolderPlus,
  RefreshCw,
  Upload,
  Shuffle,
  Plus,
  Check,
  Music2,
  X,
  Dices,
  Bookmark,
  MusicNotes, GearSix, BookOpen, Compass,
  RotateCcw,
  Mic2,
  ListMusic,
  ArrowUp,
  ArrowDown,
  FolderOpen,
  HardDrive,
  Trash2,
  Pencil,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  Activity,
} from "./icons";
function Switch({label,checked,onChange,disabled}) {
  return <label className="switchRow">{label}<input type="checkbox" role="switch" disabled={disabled} checked={!!checked} onChange={e=>onChange(e.target.checked)}/></label>
}
import catalog from "./catalog.json";
import "./style.css";
import {
  Mixer,fxProfiles,languages,styleFields,
  Effects,
  OutputOptions,
  samplers,
  schedulers,
  Lyrics,
  Tools,
  Waveform,
  getPeaks,
  mixInitial,
  fxInitial,
  stable,
} from "./Studio";
import { Designer } from "./Video";
import { Manual, ModelGuide } from "./Guide";
import { ResourceStats, ModelRemoval } from "./System";
import { IconContext, Waves, Piano, Clapperboard } from "./icons";
const api = window.__TAURI__?.core;
const call = (name, args) =>
  api?.invoke(name, args) ??
  Promise.reject("Open BeatAura.exe to use local features.");
const models = [
    "ACE-Step 1.5",
    "MiniMax Music 3",
    "YuE2",
    "ACE Music Flash",
    "Stable Audio 3 Music",
    "Stable Audio 3 Medium",
    "Stable Audio Open",
  ],
  colors = [
    "#bcf879",
    "#baa4ff",
    "#ffa77a",
    "#6adbec",
    "#ffc878",
    "#f896b9",
    "#8aacff",
  ];
const variants = [
  ["xl_turbo", "0.6b", "4b_ace", "ace_1.5_vae"],
  ["dit_fp16", "pruned_int8", "music3_dav"],
  ["yue2_3b_int8"],
  ["ace_music_v1_flash"],
  stable("small_music"),
  stable("medium"),
  stable("open"),
];
const customWeights = (() => {
  try {
    const stored=JSON.parse(localStorage.getItem("customWeights")||"{}")
    for(const [name,entry] of Object.entries(stored)){
      if(!catalog[name] && entry && typeof entry.path==="string" && typeof entry.category==="string" &&
         Number.isSafeInteger(entry.size) && entry.size>0 && Number.isInteger(entry.model) && Number.isInteger(entry.slot)){
        catalog[name]={...entry,custom:true}
      }
    }
  } catch {}
  return Object.fromEntries(Object.entries(catalog).filter(([,entry])=>entry.custom))
})()
const names = Object.keys(catalog);
const instrumentalLyrics =
  "[Intro]\n\n[Verse]\n\n[Chorus]\n\n[Bridge]\n\n[Outro]";
const isInstrumentalText = (s) => {
  const t = String(s || "").trim();
  return !t || t === instrumentalLyrics || /^\[instrumental\]$/i.test(t);
};
function defaults(i) {
  return {
    model: models[i],
    files: variants[i].map((s) => names.find((n) => n.includes(s))),
    duration: i >= 4 ? 15 : i === 3 ? 60 : 120,
    reference: "",
    negative: "",
    depth: 2,
    abc: "",
    batch: 1, keepSeed:false,
    plannerCfg: 2,
    penalty: 1.2,
    topK: [0, 50, 100, 100][i] ?? 0,
    topP: i === 0 ? 0.9 : 0.95,
    bpm: 120,
    meter: "4",
    key: "E minor",
    language: "en",
    mode: "full",
    planning: true,
    tiled: i === 1,
    codes: true,
    shift: 3,
    steps: [8, 30, 32, 15, 8, 8, 50][i],
    cfg: i === 6 ? 5 : i === 1 ? 1.7 : 1,
    temperature: i === 0 ? 0.85 : 1,
    denoise: 1,
    sampler:
      i === 6
        ? "dpmpp_3m_sde_gpu"
        : i >= 4
          ? "lcm"
          : i === 3
            ? "ab3"
            : i === 2
              ? "dpm_2"
              : "euler",
    scheduler: i === 6 ? "exponential" : i === 2 ? "sgm_uniform" : "simple",
  };
}
const finishDefaults = {
  fadeIn: 0, fadeOut: 0, normalize: false, mono: false, reverse: false, bitrate: 320,
};
const initial = {
  ...defaults(0),
  title: "",
  prompt: "",
  lyrics: "",
  format: "flac",
  seed: 0,
  random: true,
  instrumental: false,
  ...finishDefaults,
};
const examples = [
  {
    prompt:
      "Brazilian phonk, baile funk, distorted 808 sub bass, syncopated tamborzão drums, metallic cowbell melody, pitched-down Portuguese vocal chops",
    bpm: 128,
    key: "F minor",
    language: "pt",
    duration: 120,
  },
  {
    prompt:
      "Close-mic footsteps on dry concrete, heavy boots, crisp heel-to-toe cadence, dry acoustics, seamless loop, no music",
    bpm: 100,
    duration: 8,
    shift: 1.5,
    instrumental: true,
  },
  {
    prompt:
      "Haunting chamber pop, fragile soprano, music box celesta, pizzicato strings, distant thunder and cathedral reverb",
    bpm: 78,
    key: "D minor",
    language: "en",
  },
  {
    prompt:
      "Warm felt piano, brushed drums, upright bass and a late-night jazz club atmosphere",
    bpm: 90,
    key: "E minor",
    instrumental: true,
  },
  {
    prompt:
      "Liquid drum and bass, rolling breakbeats, warm reese bass, airy pads, chopped soul vocal sample, deep sub",
    bpm: 174,
    key: "G minor",
    language: "en",
    duration: 150,
  },
  {
    prompt:
      "Dusty boom bap hip hop, vinyl crackle, swung MPC drums, jazzy Rhodes chords, upright bass, sparse trumpet stabs",
    bpm: 88,
    key: "A minor",
    instrumental: true,
  },
  {
    prompt:
      "Epic orchestral trailer, thunderous taiko drums, brass swells, staccato strings, choir, rising tension, cinematic finale",
    bpm: 100,
    key: "C minor",
    instrumental: true,
    duration: 90,
  },
  {
    prompt:
      "Sunlit indie folk, fingerpicked acoustic guitar, brushed snare, upright piano, warm close harmony vocals, pedal steel",
    bpm: 104,
    key: "G major",
    language: "en",
  },
  {
    prompt:
      "Hypnotic minimal techno, driving four-on-the-floor kick, pulsing analog bass, granular textures, evolving filter sweeps",
    bpm: 132,
    key: "F minor",
    instrumental: true,
    duration: 180,
  },
  {
    prompt:
      "Smooth 70s bossa nova, nylon guitar, soft shaker, warm double bass, whispered Portuguese vocals, breezy summer afternoon",
    bpm: 96,
    key: "C major",
    language: "pt",
  },
  {
    prompt:
      "Raw garage rock, fuzzy overdriven guitars, pounding live drums, gritty male vocal, basement energy, tape saturation",
    bpm: 148,
    key: "E major",
    language: "en",
  },
  {
    prompt:
      "Hyperpop, glitchy pitched-up vocals, metallic synth stabs, distorted 808s, frantic hi-hats, bright maximalist production",
    bpm: 160,
    key: "B minor",
    language: "en",
  },
  {
    prompt:
      "Slow ambient drone, tape hiss, distant rain on a tin roof, shimmering modular pads, gentle evolving swells, no rhythm",
    bpm: 60,
    key: "D major",
    instrumental: true,
    duration: 240,
  },
  {
    prompt:
      "Classic 8-bit chiptune, square lead melody, arpeggiated pulse bass, noise-channel drums, nostalgic arcade boss battle",
    bpm: 140,
    key: "A minor",
    instrumental: true,
  },
  {
    prompt:
      "Uplifting gospel soul, Hammond organ, gospel choir call and response, tambourine, walking bass, joyful shout chorus",
    bpm: 112,
    key: "Bb major",
    language: "en",
  },
  {
    prompt:
      "Dub reggae, deep one-drop drums, spring reverb snares, melodic bassline, skanking guitar chops, echo-drenched horns",
    bpm: 76,
    key: "D minor",
    instrumental: true,
  },
  {
    prompt:
      "Aggressive metalcore, drop-tuned palm-muted riffs, double kick blasts, dissonant leads, screamed verses with clean sung chorus",
    bpm: 180,
    key: "C minor",
    language: "en",
  },
];
const size = (n) => (n / 1073741824).toFixed(2) + " GB";
const bytes = (n) =>
  n >= 1073741824
    ? (n / 1073741824).toFixed(2) + " GB"
    : n >= 1048576
      ? (n / 1048576).toFixed(1) + " MB"
      : n >= 1024
        ? Math.round(n / 1024) + " KB"
        : (n || 0) + " B";
const day = (ms) => {
  if (!ms) return "";
  const d = new Date(ms),
    diff = (Date.now() - ms) / 60000;
  if (diff < 1) return "just now";
  if (diff < 60) return Math.floor(diff) + "m ago";
  if (diff < 1440) return Math.floor(diff / 60) + "h ago";
  if (diff < 10080) return Math.floor(diff / 1440) + "d ago";
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};
import {useSnapshots,Commands,SeedLock,Budget,estimate} from "./Polish";
import "./polish.css";
const accents = ["#b9f777", "#b8a4ff", "#ffa77a", "#7fd8ff"];
const defaultPrefs = {theme:"Studio Dark",performance:"Auto",
  format: "flac",
  accent: "#b9f777",
  onTop: false,
  notify: false,
  autoplay: false,
  autoNext: true,
  resume: true,
  showWeights: false,
  autoSelect: true,
  confirmDelete: true,
  volume: 1,
  muted: false,
  shuffle: false,
};
function fixPrefs(v) {
  const d = { ...defaultPrefs, ...(v && typeof v === "object" ? v : {}) };
  if (!accents.includes(d.accent)) d.accent = defaultPrefs.accent;
  if (!["flac", "wav", "mp3", "opus"].includes(d.format))
    d.format = defaultPrefs.format;
  if (typeof d.volume !== "number" || !Number.isFinite(d.volume))
    d.volume = defaultPrefs.volume;
  d.volume = Math.min(1, Math.max(0, d.volume));
  d.muted = !!d.muted;
  d.shuffle = !!d.shuffle;
  return d;
}
const stageNames = {
  TextEncodeAceMusicFlash: "Planning music",
  CLIPTextEncode: "Encoding prompt",
  LibraryAudio: "Reading reference",
  VAEEncodeAudio: "Encoding reference",
  KSampler: "Sampling",
  TextEncodeAceStepAudio15: "Encoding prompt",
  MiniMaxMusic3TextEncode: "Encoding caption",
  YuE2GenerateABC: "Planning melody (ABC)",
  YuE2GenerateMusic: "Composing music",
  VAEDecodeAudio: "Decoding audio",
  VAEDecodeAudioTiled: "Decoding audio",
  SaveAudioAdvanced: "Saving audio",
  UNETLoader: "Loading model",
  CheckpointLoaderSimple: "Loading model",
  CLIPLoader: "Loading text encoder",
  DualCLIPLoader: "Loading text encoders",
  VAELoader: "Loading VAE",
  ModelSamplingAuraFlow: "Preparing sampler",
  EmptyAceStep15LatentAudio: "Preparing latent",
  EmptyMiniMaxMusic3LatentAudio: "Preparing latent",
  EmptyYuE2LatentAudio: "Preparing latent",
  ConditioningZeroOut: "Preparing conditioning",
};
const stageName = (s) => stageNames[s] || s;
const fmtEta = (s) =>
  s >= 60 ? Math.floor(s / 60) + "m " + (s % 60) + "s" : Math.max(1, s) + "s";
const fixSort = (v) =>
  ["newest", "oldest", "name", "size"].includes(v) ? v : "newest";
const time = (n) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
function readStored(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    if (typeof fallback !== "object")
      return typeof v === typeof fallback ? v : fallback;
    if (Array.isArray(fallback)) return Array.isArray(v) ? v : fallback;
    return v && typeof v === "object" && !Array.isArray(v) ? v : fallback;
  } catch {
    return fallback;
  }
}
function persist(key, value, fix) {
  const [v, set] = state(() => {
    const stored = readStored(key, value);
    return fix ? fix(stored) : stored;
  });
  const last = useRef(null);
  useEffect(() => {
    const save = () => {
      try {
        const s = JSON.stringify(v);
        if (s !== last.current) {
          last.current = s;
          localStorage.setItem(key, s);
        }
      } catch {}
    };
    const t = setTimeout(save, 250);
    window.addEventListener("pagehide", save);
    return () => {
      clearTimeout(t);
      window.removeEventListener("pagehide", save);
    };
  }, [v]);
  return [v, set];
}
function compatible(i, j, a) {
  if(catalog[a]?.custom)return catalog[a].model===i && catalog[a].slot===j
  const b = defaults(i).files[j];
  if (i >= 3)
    return (
      a === b ||
      (i !== 6 &&
        j === 0 &&
        a === b.replace(".safetensors", "_base.safetensors") &&
        !!catalog[a])
    );
  return (
    catalog[a]?.category === catalog[b].category &&
    a.split("_")[0] === b.split("_")[0] &&
    (!a.startsWith("qwen") || a.includes("0.6") === b.includes("0.6"))
  );
}
// A split checkpoint needs a compatible file for every slot. An ACE
// all-in-one checkpoint is a separate, complete configuration.
function installedFiles(index, found, preferred) {
  const base = defaults(index).files;
  const aio = "ace_step_1.5_turbo_aio.safetensors";
  if (index === 0 && preferred?.[0] === aio && found[aio]) return [aio];
  const files = base.map((name, slot) =>
    [preferred?.[slot], name, ...names].find(
      (n) => n && found[n] && compatible(index, slot, n),
    ),
  );
  if (files.every(Boolean)) return files;
  return index === 0 && found[aio] ? [aio] : null;
}
function normalizeDraft(v) {
  const i = Math.max(0, models.indexOf(v?.model));
  const base = defaults(i);
  const d = { ...initial, ...base, ...(v && typeof v === "object" ? v : {}) };
  d.model = models[i];
  d.files = Array.isArray(d.files) ? d.files.filter((n) => catalog[n]) : [];
  if (
    !(
      i === 0 &&
      d.files.length === 1 &&
      d.files[0] === "ace_step_1.5_turbo_aio.safetensors"
    ) &&
    (d.files.length !== base.files.length ||
      d.files.some((n, j) => !compatible(i, j, n)))
  )
    d.files = base.files;
  if (i < 4) d.reference = "";
  d.batch = Math.max(1, Math.min(8, Math.round(Number(d.batch) || 1)));
  if (d.instrumental && isInstrumentalText(d.lyrics))
    d.lyrics = instrumentalLyrics;
  return d;
}
function addTag(prompt, tag) {
  const list = String(prompt || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (list.some((s) => s.toLowerCase() === tag.toLowerCase())) return prompt;
  return [...list, tag].join(", ");
}
class Boundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error(error, info);
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="crash">
        <h2>Something went wrong</h2>
        <p>{String(this.state.error?.message || this.state.error)}</p>
        <div className="row">
          <button
            className="primary"
            onClick={() => {
              try {
                localStorage.removeItem("draft");
              } catch {}
              location.reload();
            }}
          >
            Reset draft
          </button>
          <button
            onClick={() => {
              try {
                localStorage.clear();
              } catch {}
              location.reload();
            }}
          >
            Reset app data
          </button>
        </div>
      </div>
    );
  }
}
function Wave({ i }) {
  return (
    <svg viewBox="0 0 90 56" width="86" className="wave">
      {Array.from({ length: 25 }, (_, k) => {
        let x = k * 3.7,
          h =
            4 +
            43 *
              Math.pow(Math.sin((k / 24) * Math.PI), 2) *
              (0.58 + 0.42 * Math.cos(k * 0.78 + i * 2));
        return i === 0 ? (
          <rect
            key={k}
            x={x}
            y={28 - h / 2}
            width="2"
            height={h}
            rx="1"
            fill="currentColor"
          />
        ) : (
          <path
            key={k}
            fill="none"
            stroke="currentColor"
            strokeWidth=".85"
            d={
              i === 1
                ? "M0 30 Q23 " + (k * 3 - 32) + " 45 28 T90 26"
                : "M0 30 C32 " + (k * 2 - 18) + " 55 " + (k * 3 + 6) + " 90 22"
            }
          />
        );
      })}
    </svg>
  );
}
function App() {
  const [x, set] = persist("draft", initial, normalizeDraft),
    edit = (o) => set((v) => normalizeDraft({ ...v, ...o })),
    i = Math.max(0, models.indexOf(x.model));
  const [design, setDesign] = state({}),
    [rendering, videoBusy] = state(false);
  const [mix, setMix] = persist("studioMix", mixInitial),
    [fx, setFx] = persist("effectsDraft", fxInitial),
    [peaks, setPeaks] = state([]),
    [levels,setLevels]=state({}),
    [compare, setCompare] = state(""),
    [cover, setCover] = state(""),
    [versions, setVersions] = state([]),
    [format, setFormat] = state("mp3");
  const requestId = useRef(0);
  const [weights, remember] = persist("weights", {});
  const [scanning, setScanning] = state(false);
  const [searching, setSearching] = state(false);
  const indexed = useRef(null);
  if (!indexed.current) indexed.current = readStored("modelIndex", []).filter(p => typeof p === "string");
  const scanId = useRef(0);
  const [page, setPage] = state("Overview");
  const [guideChoice,setGuide]=state(null), [paused,pauseQueue]=state(false), [jobFilter,filterJobs]=state("All"), [palette,showPalette]=state(""), [menu,showMenu]=state(false), [kind,setKind]=state("All"),[playlist,setPlaylist]=state(""),[playlistName,typePlaylist]=state(""), [playlists,saveLists]=persist("playlists",{}),[styles,storeStyles]=persist("styles",[]),[downloading,setDownloads]=state([]),[cancelling,setCancelling]=state(false),[motion,setMotion]=state(null);
  function go(name){
    if(name==="Models")return settings("Models & runtime");
    navigate(name);showMenu(false);document.querySelector("main")?.scrollTo(0,0)
  }
  function settings(name,model=null) {
    setGuide(model);
    setPage(name);
    setConfirmEngine(false);
    go("Settings");
    document.querySelector("main").scrollTop = 0;
  }
  const [speech,setSpeech] = state({
    kind:"asr",asr:"tiny-en-ru-uk",tts:"en_US-lessac-low",device:"cpu",
    source:"",text:"",language:"",task:"transcribe",precision:"int8",beam:3,
    vad:true,hint:"",mode:"clean",align:true,speed:1,volume:1,pause:.25,
    speaker:"Ryan",instruction:""
  })
  const [tab, navigate] = state("Music"),
    [sys, info] = state({ files: {} }),
    [folders, paths] = persist("paths", []),
    [toasts, setToasts] = state([]),
    [busy, work] = state(""),
    [status, update] = state(""),
    [prog, setProg] = state(null),
    [queue, enq] = persist("queue", [], (q) =>
      (Array.isArray(q) ? q : [])
        .filter((j) => j && j.id && j.data && typeof j.data === "object")
        .map((j) =>
          j.status === "running" ? { ...j, status: "interrupted" } : j,
        )
        .filter(
          (job, j, all) => job.status === "queued" || j >= all.length - 40,
        ),
    ),
    [openQ, setOpenQ] = state(false),
    [dirs, setDirs] = state(null),
    [oldLib, setOldLib] = state(""),
    [moving, setMoving] = state(false),
    runningJob = useRef(false),
    [presets, save] = persist("presets", [], (a) =>
      a.filter((v) => v && typeof v === "object").map(normalizeDraft),
    ),
    [history, record] = persist("history", {}),
    [positions, setPositions] = persist("positions", {}),
    [tracks, list] = state([]),
    [fav, star] = persist("favorites", []),
    [filter, search] = state(""),
    [liked, only] = state(false),
    [prefs, pref] = persist("prefs", defaultPrefs, fixPrefs),
    [sortBy, setSortBy] = persist("libsort", "newest", fixSort),
    [libInfo, setLibInfo] = state({}),
    [fmt, setFmt] = state("all"),
    [manage, setManage] = state(false),
    [picked, setPicked] = state([]),
    [renaming, setRenaming] = state(""),
    [renameVal, setRenameVal] = state(""),
    [askDel, setAskDel] = state(""),
    [expanded, setExpanded] = state(""),
    [usage, setUsage] = state(null),
    [confirmEngine, setConfirmEngine] = state(false),
    [log, setLog] = state({ which: "", text: "" }),
    [diag, setDiag] = state(null),
    [exporting, setExporting] = state(false),
    [dropping, setDropping] = state(false);
  const [song, select] = state(""),
    [playing, play] = state(false),
    [pos, seek] = state(0),
    [len, length] = state(0),
    [loop, repeat] = state(false),
    audio = useRef(),
    lyrics = useRef(),
    savedLyrics = useRef(""),
    toastId = useRef(0),
    pendingPos = useRef(0),
    escRef = useRef(false);
  const say = (text) => {
    if (!text) {
      setToasts([]);
      return;
    }
    const id = ++toastId.current;
    const s = String(text);
    setToasts((t) => [...t.slice(-3), { id, text: s }]);
    setTimeout(
      () => setToasts((t) => t.filter((a) => a.id !== id)),
      s.length > 140 ? 10000 : 4500,
    );
  };
  const rememberPos = (name, t) => {
    if (!name || !prefs.resume) return;
    setPositions((m) => ({ ...m, [name]: Math.max(0, t || 0) }));
  };
  const fail = (e) => say(String(e)),
    refresh = () =>
      call("library_info")
        .then((rows) => {
          record(prev=>{
            const next={...prev};
            for(const {name,recipe:r} of rows){
              if(!r||next[name]||typeof r.prompt!=="string"||typeof r.model!=="string"||!Array.isArray(r.files)||!r.files.every(n=>typeof n==="string"&&catalog[n]))continue;
              if(r.effect && (!fxProfiles[r.effect.profile]||typeof r.effect.sound!=="string"))continue;
              if(!r.effect&&!models.includes(r.model))continue;
              next[name]=r;
            }
            return next
          });
          list(rows.map((r) => r.name));
          setLibInfo(Object.fromEntries(rows.map((r) => [r.name, r])));
        })
        .catch(fail);
  const handleUpdate = (s) => {
    if (typeof s === "string" && s.startsWith("progress ")) {
      try {
        setProg(JSON.parse(s.slice(9)));
        return;
      } catch {}
    }
    setProg(null);
    update(s);
  };
  const performanceMode=performanceProfile(sys,prefs.performance)
  const run = (action, data = {}) => {
    let updates = new api.Channel();
    updates.onmessage = handleUpdate;
    return call("run", {
      data: { ...data, customWeights, threads:performanceMode.threads, folders, action, library: null, known: indexed.current },
      updates,
    });
  };
  async function searchDrives() {
    if (!api || searching) return;
    setSearching(true);
    try {
      const found = await call("search_drives");
      if (!found) return;
      indexed.current = Object.values(found);
      localStorage.setItem("modelIndex", JSON.stringify(indexed.current));
      info(prev => ({ ...prev, files: { ...found, ...prev.files } }));
    } catch(e) {
      fail(e);
    } finally {
      setSearching(false);
    }
  }
  async function scan(f = folders) {
    const id = ++scanId.current;
    setScanning(true);
    try {
      const s = await run("scan", { folders: f });
      if (id !== scanId.current) return;
      info(prev=>({...prev,...s}));
      if (!s.cpu || !s.ram) call("hardware").then(spec => {
        if (scanId.current === id) info(prev => ({...prev,...spec}));
      }).catch(() => {});
      call("paths").then(setDirs).catch(fail);
      await refresh();
      if (!s.engine && !localStorage.setup) go("Models");
    } catch (e) {
      if (id !== scanId.current) return;
      info({ files: {} });
      go("Models");
      say("Model scan failed. Check the runtime and rescan. " + e);
    } finally {
      if (id === scanId.current) setScanning(false);
    }
  }
  useEffect(() => {
    document.querySelector("main").scrollTop = 0;
    setConfirmEngine(false);
    if (api && ["SFX", "Library", "Visualizer", "Speech"].includes(tab)) refresh();
  }, [tab]);
  useEffect(() => {
    if (api) {
      scan().then(searchDrives);
      call("paths")
        .then(setDirs)
        .catch(() => {});
    }
  }, []);
  useEffect(() => {
    document.documentElement.style.setProperty("--accent", prefs.accent);
  document.documentElement.dataset.theme=prefs.theme;
  }, [prefs.accent,prefs.theme]);
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    const ratio=compare && levels[song] && levels[compare] ? Math.min(1,levels[compare]/levels[song]):1;
    a.volume = prefs.volume*ratio;
    a.muted = prefs.muted;
  }, [prefs.volume, prefs.muted,song,compare,levels]);
  useEffect(() => {
    try {
      window.__TAURI__?.window
        ?.getCurrentWindow()
        .setAlwaysOnTop(!!prefs.onTop)
        .catch(() => {});
    } catch {}
  }, [prefs.onTop]);
  useEffect(() => {
    let current = true;
    if (tab === "Settings" && ["Overview","Storage"].includes(page) && api && !busy)
      call("storage")
        .then(value => current && setUsage(value))
        .catch(e => current && fail(e));
    return () => { current = false; };
  }, [tab, page, busy, sys.files]);
  useEffect(() => {
    if (!api) return;
    let unlisten;
    let alive = true;
    try {
      const webview = window.__TAURI__?.webview?.getCurrentWebview?.();
      webview
        ?.onDragDropEvent((event) => {
          const p = event.payload || {};
          if (p.type === "enter" || p.type === "over") setDropping(true);
          if (p.type === "leave") setDropping(false);
          if (p.type === "drop") {
            setDropping(false);
            const paths = Array.isArray(p.paths) ? p.paths : [];
            if (!paths.length) return;
            const target=document.elementFromPoint(p.position?.x/devicePixelRatio||0,p.position?.y/devicePixelRatio||0);
            call("import_paths", { paths })
              .then((r) => {
                if (r.imported) refresh().then(()=>dropHandler.current(r.first,target));
                const bits = [];
                if (r.imported)
                  bits.push(
                    `Imported ${r.imported} track${r.imported === 1 ? "" : "s"}`,
                  );
                if (r.skipped) bits.push(`${r.skipped} already in library`);
                if (r.rejected) bits.push(`${r.rejected} unsupported`);
                say(bits.join(" · ") || "Nothing to import");
              })
              .catch(fail);
          }
        })
        .then((u) => {
          if (alive) unlisten = u;
          else {
            try {
              u?.();
            } catch {}
          }
        })
        .catch(() => {});
    } catch {}
    return () => {
      alive = false;
      try {
        unlisten?.();
      } catch {}
    };
  }, []);
  const missing = x.files.filter((n) => !sys.files[n]);
  const external = Object.keys(sys.files).filter(n => !sys.files[n].toLowerCase().startsWith((sys.folder + "\\").toLowerCase()));
  const shared = x.files.filter(n => external.includes(n));
  const weightSize = list => bytes(list.reduce((sum, n) => sum + catalog[n].size, 0));
  const setJob = (id, patch) =>
    enq((q) => q.map((j) => (j.id === id ? { ...j, ...patch } : j)));
  async function perform(action, data = x, id = null) {
    if (!api) return say("Use the Windows app for local generation.");
    if(action==="download"&&!data.localize){
      data={...data,files:data.files.filter(n=>!sys.files[n])};
      if(!data.files.length)return say("These weights are already installed.");
    }
    setCancelling(false);setDownloads(action==="download"&&!data.localize?data.files:[]);work(action);
    say("");
    update("Preparing…");
    setProg(null);
    try {
      let result;
      result = await run(action, data);
      if (action === "generate") {
        record((v) => ({ ...v, [result]: data }));
        setVersions((v) => [result, ...v].slice(0, 100));
        if (id) setJob(id, { status: "done", result, finishedAt: Date.now() });
        await refresh();
        if (
          !document.querySelector(".designer") &&
          (prefs.autoplay || audio.current.paused)
        )
          await load(result, prefs.autoplay);
        say("Saved " + result);
        if (
          prefs.notify &&
          typeof Notification !== "undefined" &&
          Notification.permission === "granted"
        )
          try {
            new Notification("Render finished", { body: result });
          } catch {}
      } else if (["edit", "stems", "convert"].includes(action)) {
        await refresh();
        say(Array.isArray(result) ? "Saved " + result.join(", ") : result);
      } else {
        say(result);
        if (id) setJob(id, { status: "done", finishedAt: Date.now() });
        await scan();
      }
    } catch (e) {
      const cancelled = String(e).includes("Cancelled");
      if (action === "download" || action === "install") await scan();
      if (id)
        setJob(id, {
          status: cancelled ? "cancelled" : "failed",
          error: String(e),
          finishedAt: Date.now(),
        });
      if (!cancelled) fail(e);
      else if(action==="download")say("Transfer cancelled. Completed models are safe. Download again to resume.");
    } finally {
      setDownloads([]);setCancelling(false);
      work("");
      update("");
      setProg(null);
    }
  }
  useEffect(() => {
    if (paused || busy || runningJob.current) return;
    const next = queue.find((j) => j.status === "queued");
    if (!next) return;
    runningJob.current = true;
    setJob(next.id, { status: "running", startedAt: Date.now() });
    perform("generate", next.data, next.id).finally(() => {
      runningJob.current = false;
    });
  }, [busy, queue, paused]);
  const cancelJob = (job) => {
    if (job.status === "running") call("stop").catch(fail);
    else setJob(job.id, { status: "cancelled", finishedAt: Date.now() });
  };
  const cancelAll = () => {
    if (queue.some((j) => j.status === "running")) call("stop").catch(fail);
    enq((q) =>
      q.map((j) =>
        j.status === "queued" || j.status === "running"
          ? { ...j, status: "cancelled", finishedAt: Date.now() }
          : j,
      ),
    );
  };
  const shiftJob = (id, d) =>
    enq((q) => {
      const idx = q.findIndex((j) => j.id === id);
      if (idx < 0 || q[idx].status !== "queued") return q;
      let k = idx + d;
      while (k >= 0 && k < q.length && q[k].status !== "queued") k += d;
      if (k < 0 || k >= q.length) return q;
      const next = [...q];
      [next[idx], next[k]] = [next[k], next[idx]];
      return next;
    });
  async function changeLibrary() {
    try {
      const f = await call("folder");
      if (!f) return;
      const prev = dirs?.library || sys.library || "";
      const res = await call("set_library", { path: f });
      setPicked([]);
      setAskDel("");
      setExpanded("");
      setRenaming("");
      setManage(false);
      setCompare("");
      setVersions([]);
      stopIfPlaying(song);
      edit({ reference: "" });
      setDirs((d) => ({ ...(d || {}), library: res.library }));
      if (prev && prev !== res.library) setOldLib(prev);
      await refresh();
      say("Library folder updated");
    } catch (e) {
      fail(e);
    }
  }
  async function moveOldTracks() {
    try {
      const n = await call("move_tracks", {
        from: oldLib,
        to: dirs?.library || "",
      });
      setOldLib("");
      await refresh();
      say(`Copied ${n} track${n === 1 ? "" : "s"} to the new library`);
    } catch (e) {
      fail(e);
    }
  }
  async function changeRoot() {
    try {
      const f = await call("folder");
      if (!f) return;
      setMoving(true);
      await call("move_data", { path: f });
      location.reload();
    } catch (e) {
      fail(e);
      setMoving(false);
    }
  }
  const setPref = (k, v) => {
    pref((p) => ({ ...p, [k]: v }));
    if (k === "format") edit({ format: v });
    if (
      k === "notify" &&
      v &&
      typeof Notification !== "undefined" &&
      Notification.permission === "default"
    )
      try {
        Notification.requestPermission().catch(() => {});
      } catch {}
  };
  const toggleFav = (n) =>
    star((f) => (f.includes(n) ? f.filter((a) => a !== n) : [...f, n]));
  const togglePick = (n) =>
    setPicked((p) => (p.includes(n) ? p.filter((a) => a !== n) : [...p, n]));
  const importAudio = () =>
    call("sound", { name: "", save: false }).then(refresh).catch(fail);
  async function exportLibrary(selected = null) {
    if (exporting) return;
    setExporting(true);
    try {
      const r = await call("export_library", { names: selected });
      if (r?.cancelled) return;
      say(`Exported ${r.count} track${r.count === 1 ? "" : "s"} to ${r.path}`);
    } catch (e) {
      fail(e);
    } finally {
      setExporting(false);
    }
  }
  function stopIfPlaying(name) {
    if (song !== name) return;
    const a = audio.current;
    requestId.current++;
    setPeaks([]);
    a.pause();
    if (a.src) URL.revokeObjectURL(a.src);
    a.removeAttribute("src");
    a.load();
    select("");
    play(false);
    seek(0);
    length(0);
  }
  async function renameTrack(oldName) {
    const v = renameVal.trim();
    if (!v || v === oldName) return setRenaming("");
    try {
      const next = await call("rename_track", { name: oldName, newName: v });
      setRenaming("");
      if (next === oldName) return;
      star((f) => f.map((a) => (a === oldName ? next : a)));
      record((h) => {
        if (!(oldName in h)) return h;
        const copy = { ...h };
        copy[next] = copy[oldName];
        delete copy[oldName];
        return copy;
      });
      updateLists(oldName,next);
      if (song === oldName) select(next);
      setVersions((v) => v.map((n) => (n === oldName ? next : n)));
      if (x.reference === oldName) edit({ reference: next });
      if (compare === oldName) setCompare(next);
      setPicked((p) => p.map((a) => (a === oldName ? next : a)));
      if (expanded === oldName) setExpanded(next);
      await refresh();
      say("Renamed to " + next);
    } catch (e) {
      fail(e);
    }
  }
  function updateLists(oldName,next){
    saveLists(current=>Object.fromEntries(Object.entries(current).map(([label,names])=>[label,names.flatMap(n=>n!==oldName?[n]:next?[next]:[])])))
    enq(current=>current.map(j=>j.result===oldName?{...j,result:next}:j))
  }
  async function deleteTrack(name) {
    try {
      await call("delete_track", { name });updateLists(name,"");
      stopIfPlaying(name);
      star((f) => f.filter((a) => a !== name));
      setPicked((p) => p.filter((a) => a !== name));
      record((h) =>
        Object.fromEntries(Object.entries(h).filter(([n]) => n !== name)),
      );
      if (expanded === name) setExpanded("");
      setAskDel("");
      await refresh();
      say("Deleted " + name);
    } catch (e) {
      fail(e);
    }
  }
  async function deletePicked() {
    const names = [...picked];
    setAskDel("");
    if (!names.length) return;
    try {
      let n = 0;
      for (const name of names) {
        await call("delete_track", { name });updateLists(name,"");
        stopIfPlaying(name);
        n++;
      }
      star((f) => f.filter((a) => !names.includes(a)));
      record((h) =>
        Object.fromEntries(
          Object.entries(h).filter(([n]) => !names.includes(n)),
        ),
      );
      if (names.includes(expanded)) setExpanded("");
      setPicked([]);
      await refresh();
      say(`Deleted ${n} track${n === 1 ? "" : "s"}`);
    } catch (e) {
      fail(e);
      await refresh();
    }
  }
  async function diagnose() {
    if (!api) return;
    work("diagnose");
    say("");
    update("Running diagnostics…");
    setDiag(null);
    try {
      const res = await run("diagnose", { files: x.files });
      setDiag(Array.isArray(res) ? res : []);
      call("storage")
        .then(setUsage)
        .catch(() => {});
    } catch (e) {
      fail(e);
    } finally {
      work("");
      update("");
    }
  }
  async function showLog(which) {
    try {
      const text = await call("read_log", { which });
      setLog({ which, text });
    } catch (e) {
      fail(e);
    }
  }
  async function clearLogs() {
    try {
      await call("clear_logs");
      setLog({ which: "", text: "" });
      say("Logs cleared");
      call("storage")
        .then(setUsage)
        .catch(() => {});
    } catch (e) {
      fail(e);
    }
  }
  async function deleteModels(names) {
    if (maintenanceBlocked || !names.length) return;
    work("maintenance");
    update("Deleting selected model files…");
    try {
      const removed = await call("delete_models", { names });
      say("Deleted " + names.length + " model files · " + bytes(removed));
    } catch (e) {
      fail(e);
    } finally {
      setDiag(null);
      setUsage(null);
      await scan();
      update("");
      work("");
    }
  }
  async function cleanRuntime(remove) {
    if (maintenanceBlocked || (remove && !confirmEngine)) return;
    setConfirmEngine(false);
    work("maintenance");
    update(remove ? "Removing generation engine…" : "Clearing cache…");
    try {
      const freed = await call("clean_runtime", { remove, folders });
      say((remove ? "Generation engine removed" : "Cache cleared") + " · " + bytes(freed));
    } catch (e) {
      fail(e);
    } finally {
      if (remove) {
        setDiag(null);
        info(s => ({ ...s, engine: "", stemsReady: false }));
        await scan();
      }
      update("");
      work("");
    }
  }
  function report() {
    const lines = [
      "BeatAura diagnostics",
      "OS: " + (sys.os || "?"),
      "CPU: " + (sys.cpu || "?") + (sys.cores ? ` (${sys.cores} threads)` : ""),
      "GPU: " +
        (sys.gpu || "?") +
        (sys.vram ? ` · ${sys.gpuUsed || 0}/${sys.vram} MB VRAM` : "") +
        (sys.driver ? ` · driver ${sys.driver}` : ""),
      "Memory: " +
        (sys.ram ? `${sys.ramUsed ?? 0}% of ${sys.ram} GB used` : "?"),
      "Free disk: " + (sys.free ? size(sys.free) : "?"),
      "Runtime: " + (sys.engine || "not installed"),
      "Python: " + (sys.pyver || "?"),
      "PyTorch: " +
        (sys.torch || "?") +
        (sys.cuda ? ` · CUDA ${sys.cuda}` : ""),
      "Data folder: " + (dirs?.root || sys.home || "?"),
      "Library: " + (dirs?.library || sys.library || "?"),
      "Model storage: " + (sys.folder || "?"),
      ...(diag
        ? ["", ...diag.map((d) => (d.ok ? "[ok] " : "[!!] ") + d.text)]
        : []),
    ];
    const text = lines.join("\n");
    if (navigator.clipboard?.writeText)
      navigator.clipboard
        .writeText(text)
        .then(() => say("Report copied to clipboard"))
        .catch(() => say(text));
    else say(text);
  }
  function submit(e) {
    e.preventDefault();
    if (!sys.engine || missing.length) {
      go("Models");
      return;
    }
    if (x.reference && !tracks.includes(x.reference))
      return say("Choose an available reference track or clear the reference.");
    if (!x.prompt.trim()) return say("Enter a music description.");
    addJobs(x);
  }
  function addJobs(d) {
    if(performanceMode.threads && sys.ram && !sys.vram){
      const weightGB=d.files.reduce((total,n)=>total+(catalog[n]?.size||0),0)/2**30
      if(weightGB+2.5>sys.ram && !window.confirm("This model needs about "+weightGB.toFixed(1)+" GB for weights alone. Your PC has "+sys.ram+" GB RAM. Windows may run out of memory. Continue?"))return
    }
    const count = Math.min(8, Math.max(1, Number(d.batch) || 1));
    const seed = d.random ? Math.floor(Math.random() * 1e14) : Number(d.seed);
    enq((q) => [
      ...q,
      ...Array.from({ length: count }, (_, k) => ({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        status: "queued",
        data: {
          ...d,
          batch: 1,
          styleMix:d.effect?undefined:mix, seed: (seed + (d.keepSeed?0:k)) % (Number.MAX_SAFE_INTEGER + 1),
          title: d.title || d.model,
        },
      })),
    ]);
    say(count === 1 ? "Added to queue" : count + " takes queued");
  }
  async function load(name, start = true, at = null) {
    if (!name) return;
    try {
      const a = audio.current;
      if (song && song !== name && a) rememberPos(song, a.currentTime);
      const id = ++requestId.current;
      pendingPos.current = at ?? (prefs.resume ? positions[name] ?? 0 : 0);
      const bytes = await call("sound", { name, save: false });
      if (id !== requestId.current) return;
      setPeaks([]);
      URL.revokeObjectURL(a.src);
      a.src = URL.createObjectURL(
        new Blob([bytes], {
          type:
            "audio/" +
            ({ mp3: "mpeg", opus: "ogg", m4a: "mp4" }[name.split(".").pop()] ||
              name.split(".").pop()),
        }),
      );
      select(name);
      getPeaks(bytes)
        .then((v) => {
          if(id===requestId.current){setPeaks(v.peaks);setLevels(old=>({...old,[name]:v.rms}))}
        })
        .catch(() => {});
      if (start) await a.play();
    } catch (e) {
      fail(e);
    }
  }
  const exts = [
    ...new Set(
      tracks
        .map((n) => (libInfo[n]?.ext || n.split(".").pop() || "").toLowerCase())
        .filter(Boolean),
    ),
  ].sort();
  const dropHandler=useRef();
  dropHandler.current=(name,target)=>{
    if(!name||rendering)return;
    if(target?.closest("footer"))return load(name,true,0);
    if(tab==="Visualizer")return load(name,false,0);
    if(tab==="Music"){edit({...(i<4?profile(bestStable):{}),reference:name,denoise:.6});say("Music reference added")}
    if(tab==="SFX"){setFx(v=>({...v,reference:name}));say("SFX reference added")}
  };
  const musicHistory=useSnapshots(x,set), fxHistory=useSnapshots(fx,setFx);
  const view = tracks
    .filter(n=>(!playlist||playlists[playlist]?.includes(n))&&(kind==="All"||(kind==="SFX")===!!history[n]?.effect))
    .filter(
      (n) =>
        (!liked || fav.includes(n)) &&
        (fmt === "all" ||
          (libInfo[n]?.ext || n.split(".").pop() || "").toLowerCase() ===
            fmt) &&
        n.toLowerCase().includes(filter.trim().toLowerCase()),
    )
    .sort((a, b) => {
      const A = libInfo[a] || {},
        B = libInfo[b] || {};
      if (sortBy === "oldest") return (A.modified || 0) - (B.modified || 0);
      if (sortBy === "name")
        return a.localeCompare(b, undefined, {
          numeric: true,
          sensitivity: "base",
        });
      if (sortBy === "size") return (B.size || 0) - (A.size || 0);
      return (B.modified || 0) - (A.modified || 0);
    });
  const totalLib = tracks.reduce((t, n) => t + (libInfo[n]?.size || 0), 0);
  const skip = (d) => {
    const order = view.length ? view : tracks;
    if (!order.length) return;
    if (prefs.shuffle && d > 0 && order.length > 1) {
      const others = order.filter((n) => n !== song);
      return load(others[Math.floor(Math.random() * others.length)]);
    }
    const idx = order.indexOf(song),
      base = idx < 0 ? (d > 0 ? -1 : 0) : idx;
    load(order[(base + d + order.length) % order.length]);
  };
  useEffect(() => {
    const save = () => {
      const a = audio.current;
      if (song && a && !a.paused) rememberPos(song, a.currentTime);
    };
    window.addEventListener("pagehide", save);
    return () => window.removeEventListener("pagehide", save);
  }, [song]);
  useEffect(() => {
    const onKey = (e) => {
      if(document.querySelector("dialog[open]"))return;
      if(e.ctrlKey && e.code==="Enter" && ["Music","SFX"].includes(tab)){e.preventDefault();if(!e.repeat)document.querySelector("main .generate")?.click();return}
      if(!rendering && ((e.ctrlKey&&["KeyK","Slash"].includes(e.code))||(e.key==="?"&&!e.target.closest("input,textarea,[contenteditable]")))){e.preventDefault();showPalette(e.code==="KeyK"?"find":"help");return}
      if(e.key==="Escape"){showMenu(false);setOpenQ(false)}
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (
        t &&
        t.closest &&
        t.closest("input, textarea, select, button, [contenteditable='true']")
      )
        return;
      if (e.code === "Space") {
        e.preventDefault();
        const a = audio.current;
        if (!a) return;
        if (song) {
          if (a.paused) a.play().catch(fail);
          else a.pause();
        } else if (view.length || tracks.length) load(view[0] || tracks[0]);
        else go("Library");
      } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        const a = audio.current;
        if (!a || !song) return;
        e.preventDefault();
        const max = len || a.duration || 0;
        a.currentTime = Math.max(
          0,
          Math.min(max, a.currentTime + (e.key === "ArrowRight" ? 5 : -5)),
        );
      } else if (e.key.toLowerCase() === "m") {
        pref((p) => ({ ...p, muted: !p.muted }));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [song, len, view, tracks]);
  const field = (k, label, options, min = 0, max = 100, step = 1) => (
    <label className="field">
      {label}
      {options ? (
        <select value={x[k]} onChange={(e) => edit({ [k]: e.target.value })}>
          {options.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      ) : (
        <input
          type="number"
          required
          min={min}
          max={max}
          step={step}
          value={x[k]}
          onChange={(e) =>
            edit({ [k]: e.target.value === "" ? "" : Number(e.target.value) })
          }
        />
      )}
    </label>
  );
  const toggle = (k, title) => (
    <Switch
      theme="dark"
      color={prefs.accent}
      size="sm"
      labelSide="left"
      label={title}
      checked={x[k]}
      onChange={(v) => edit({ [k]: v })}
    />
  );
  const prefToggle = (k, title) => (
    <Switch
      theme="dark"
      color={prefs.accent}
      size="sm"
      labelSide="left"
      label={title}
      checked={!!prefs[k]}
      onChange={(v) => setPref(k, v)}
    />
  );
  const local = React.useMemo(
    () => models.map((_, j) => installedFiles(j, sys.files, weights[j])),
    [sys.files, weights],
  );
  function profile(j, files = local[j] || weights[j] || defaults(j).files) {
    const def = defaults(j);
    const opts = { ...def, files };
    if (arguments.length === 1 && !weights[j] && (performanceMode.threads || sys.vram && sys.vram <= 8192)) {
      if (j === 0 && files.length === 4 && !files.every((n) => sys.files[n]))
        opts.files = [
          "acestep_v1.5_turbo.safetensors",
          files[1],
          "qwen_1.7b_ace15.safetensors",
          files[3],
        ];
      if (j === 1 && !files.every((n) => sys.files[n]))
        opts.files = [
          "minimax_music3_dit_int8_convrot.safetensors",
          ...files.slice(1),
        ];
    }
    if (files[0]?.endsWith("_base.safetensors") && j >= 4)
      Object.assign(opts, { steps: 50, cfg: 7 });
    if (j === 0 && !files[0].includes("turbo"))
      Object.assign(opts, { steps: 50, cfg: 5 });
    if (sys.vram && sys.vram <= 8192) {
      opts.tiled = true;
      opts.duration = Math.min(opts.duration, 45);
      if (j === 0) opts.codes = false;
    }
    return laptopDraft(opts,performanceMode);
  }
  const modelOrder = [3, 4, 5, 6, 0, 1, 2];
  const installed = modelOrder.filter((j) => local[j]);
  const music = tab === "Music";
  function selectInstalled() {
    if (!prefs.autoSelect || !installed.length || !missing.length) return;
    if (x.reference && !local[i]) return;
    const j = local[i] ? i : installed[0];
    edit(j === i ? {files: local[j]} : profile(j, local[j]));
  }
  useEffect(() => {
    if (music) selectInstalled();
  }, [sys.files]);
  function modelLabel(j) {
    const files = j === i && (!music || !missing.length) ? x.files : profile(j).files;
    if (files.every(n => sys.files[n]))
      return (sys.engine ? "✓ " + models[j] + " · Ready" : models[j] + " · Installed · runtime needed") + " · " + weightSize(files);
    return models[j] + " · " + size(files.reduce((t,n) => t + catalog[n].size, 0));
  }
  const choose = (
    <article className="modelStrip">
      <div className="row">
        <Layers />
        <select
          aria-label="Music model"
          value={music && missing.length ? "" : i}
          disabled={music && !installed.length}
          onChange={(e) => edit(profile(+e.target.value))}
        >
          {music && missing.length > 0 && (
            <option disabled value="">
              {scanning ? "Scanning…" : installed.length ? "Choose an installed model" : "No complete models found"}
            </option>
          )}
          {(music ? installed : modelOrder).map((j) => (
            <option key={j} value={j}>
              {modelLabel(j)}
            </option>
          ))}
        </select>
        {music && (
          <button type="button" disabled={scanning} onClick={() => scan()} title="Rescan model folders">
            <RefreshCw /> {scanning ? "Scanning…" : "Rescan"}
          </button>
        )}
        <span style={{ color: colors[i] }}>
          <Wave i={i} />
        </span>
      </div>
      <small>
        {
          music && missing.length ? "Open Models to download weights or add a folder." : [
            "Song generation · tempo and key controls",
            "Long-form songs · caption and lyrics",
            "Melody and chord planning · up to 15 min",
            "Flash · ABC score and lyrics",
            "Compact instrumental and remix model",
            "Music, ambience and reference audio",
            "Short loops, instruments and Foley",
          ][i]
        }
      </small>
      {music && prefs.showWeights && !missing.length && (
        <small style={{overflowWrap:"anywhere"}}>{x.files.map(n => n + " · " + bytes(catalog[n].size)).join("  /  ")}</small>
      )}
      {music && <div className="row">
        <small>{installed.length} installed · {sys.engine ? installed.length : 0} ready</small>
        <button type="button" className="plain" onClick={() => go("Models")}>
          Manage models
        </button>
      </div>}
    </article>
  );
  const bestStable =
    [4, 5, 6].find((j) => profile(j).files.every((n) => sys.files[n])) ?? 4;
  function remix(name) {
    const h=history[name];
    if(h?.effect){setFx({...h.effect,reference:name,seed:h.seed,random:false});go("SFX");return}
    if(h&&models.indexOf(h.model)>=4){set(normalizeDraft({...h,reference:name,random:false}));go("Music");return}
    edit({
      ...profile(bestStable),
      reference: name,
      duration: Math.min(47, Math.max(1, Math.round(len))),
      denoise: 0.6,
      ...(h?{seed:h.seed,random:false,title:h.title,format:h.format,bpm:h.bpm,key:h.key}:{}),
      prompt: h?.prompt || x.prompt || "Rework the melody with a warm analog texture",
    });
    go("Music");
  }
  async function sendStyle(prompt, notes, reference = false) {
    let changes = {
      prompt,
      ...styleFields(mix),
      reference: "",
    };
    if (reference) {
      if (!sys.engine) {
        say("Install the runtime for melody export");
        go("Models");
        return;
      }
      try {
        if (busy) return say("Wait until the current job finishes");
        const name = await run("melody", { notes, bpm: mix.bpm });
        await refresh();
        changes = {
          ...profile(bestStable),
          ...changes,
          reference: name,
          denoise: 0.55,
          duration: Math.round((1920 / mix.bpm) * 100) / 100,
        };
      } catch (e) {
        fail(e);
        return;
      }
    }
    say("Style sent to Music");edit(changes);
    go("Music");
  }
  async function project(saveFile) {
    try {
      const payload = {
        version: 1,
        draft: x,
        art: cover,
        versions,
        mix,
        fx,
        design,
      };
      if (
        saveFile &&
        new Blob([JSON.stringify(payload)]).size > 8 * 1024 * 1024
      )
        throw Error(
          "Project exceeds 8 MB. Reduce the artwork or background size.",
        );
      const value = await call("project", { data: saveFile ? payload : null });
      if (!value) return;
      if (saveFile) {
        say("Project saved");
        return;
      }
      if (
        value.version !== 1 ||
        !models.includes(value.draft?.model) ||
        typeof value.draft.prompt !== "string" ||
        typeof value.draft.lyrics !== "string"
      )
        throw Error("Invalid project");
      const clean = normalizeDraft(value.draft);
      if (
        typeof clean.title !== "string" ||
        typeof clean.format !== "string" ||
        !["mp3", "wav", "flac", "opus"].includes(clean.format)
      )
        throw Error("Invalid project metadata");
      if (!Array.isArray(value.versions) || !value.mix || !value.fx)
        throw Error("Project is missing studio settings");
      for (const [base, data] of [
        [mixInitial, value.mix],
        [fxInitial, value.fx],
      ])
        for (const [k, v] of Object.entries(base))
          if (typeof v !== typeof data[k])
            throw Error("Invalid project field " + k);
      if (
        value.design &&
        Object.values(value.design).some(
          (v) => typeof v === "object" && !Array.isArray(v),
        )
      )
        throw Error("Invalid design");
      if (
        value.design?.resolution &&
        ![720, 1080].includes(+value.design.resolution)
      )
        throw Error("Invalid resolution");
      if (value.design?.fps && ![24, 30, 60].includes(+value.design.fps))
        throw Error("Invalid frame rate");
      for (const key of Object.keys(clean))
        if (
          !Object.hasOwn(
            { ...initial, ...defaults(models.indexOf(clean.model)) },
            key,
          )
        )
          delete clean[key];
      for (const [k, v] of Object.entries(
        defaults(models.indexOf(clean.model)),
      ))
        if (k !== "files" && typeof clean[k] !== typeof v)
          throw Error("Invalid setting " + k);
      if (
        value.mix &&
        Array.isArray(value.mix.notes) &&
        value.mix.notes.length === 16 &&
        ["A minor", "C major", "D major", "E minor"].includes(value.mix.scale)
      )
        setMix(value.mix);
      if (value.fx && [0, 1, 2, 3, 4].includes(value.fx.profile))
        setFx(value.fx);
      setCover(
        /^data:image\/(jpeg|png|webp);base64,/.test(value.art) ? value.art : "",
      );
      setVersions((value.versions || []).filter((n) => typeof n === "string"));
      if (value.design && typeof value.design === "object") {
        const d = value.design;
        for (const k of ["logo", "background"])
          if (d[k] && !/^data:image\/(jpeg|png|webp);base64,/.test(d[k]))
            throw Error("Invalid project image");
        if (
          d.eq &&
          (!Array.isArray(d.eq) ||
            d.eq.length !== 5 ||
            !d.eq.every((n) => Number.isFinite(n) && Math.abs(n) <= 12))
        )
          throw Error("Invalid EQ");
        if (
          d.font &&
          !["Heavy", "Classic", "Mono", "Italic", "Wide"].includes(d.font)
        )
          throw Error("Invalid typeface");
        if(d.density!=null&&(!Number.isFinite(d.density)||d.density<0||d.density>500))throw Error("Invalid particle count");
        motion?.close();setMotion(null);setDesign(d);
      }
      savedLyrics.current = "";
      set(clean);
      go("Music");
    } catch (e) {
      fail(e);
    }
  }
  const setup = !sys.engine || missing.length > 0;
  const queued = queue.filter((j) => j.status === "queued").length;
  const jobRank=j=>j.status==="running"?0:j.status==="queued"?1:2;
  const running=queue.find(j=>j.status==="running");
  const lastTake=tracks.find(n=>history[n]?.effect);
  const queueHint=(running?"1 running":"Idle")+" · "+queued+" queued"+(paused?" · Paused":"");
  const [workspace,rememberWorkspace]=state("Music");
  useEffect(()=>{if(["Music","SFX"].includes(tab))rememberWorkspace(tab)},[tab])
  const activeModel=running?.data.model || (tab==="Speech"?speechCatalog[speech[speech.kind]].label:workspace==="SFX"?"Stable Audio · "+fxProfiles[fx.profile][0]:x.model);
  function visualize(n){if(n!==song)load(n,false,0);go("Visualizer");setOpenQ(false)}
  const activeQ = queued + queue.filter((j) => j.status === "running").length;
  const maintenanceBlocked = !api || !!busy || !!activeQ || scanning || moving || rendering;
  const pct =
    prog && prog.total
      ? Math.max(0, Math.min(100, Math.round((prog.step / prog.total) * 100)))
      : null;
  const transferring=busy==="download"&&downloading.length>0;
  const cancelTransfer=<button type="button" className="danger cancelTransfer" disabled={cancelling} onClick={async()=>{
    setCancelling(true);try{await call("stop")}catch(e){setCancelling(false);fail(e)}
  }}><X/>{cancelling?"Cancelling…":"Cancel download"}</button>;
  const etaSec =
    pct != null && prog.step > 0 && prog.elapsed > 0
      ? Math.max(
          0,
          Math.round((prog.elapsed * (prog.total - prog.step)) / prog.step),
        )
      : null;
  return (
    <>
      <header>
        <strong>
          <img className="logo" src={beatAuraMark} alt="" />
          BeatAura
        </strong>
        <nav>
          {Object.entries({
            "Music": AudioLines,
            SFX: Waves,
            Speech: Mic2,
            "Style Studio": Piano,
            "Visualizer": Clapperboard,
            Library,

            Settings: GearSix,
          }).map(([s, I]) => (
            <button
              key={s}
              disabled={rendering}
              className={tab === s ? "active" : ""}
              onClick={() => {
                localStorage.setup = "yes";
                if (s === "Music" && tab==="Settings") selectInstalled();
                go(s);
              }}
            >
              <I />
              {s}
            </button>
          ))}
        </nav>
        <div className="head-right">
          <button disabled={rendering} className="modelPill" title={(running?"Generating with ":"Selected model · ")+activeModel} onClick={()=>tab==="Speech"&&!running?document.querySelector(".speechStudio aside select")?.focus():go("Models")}><Layers/>{activeModel}</button>
          <div className="queue-wrap">
            <button
              type="button"
              className={"queue-btn" + (activeQ ? " active" : "")}
              aria-haspopup="true"
              aria-expanded={openQ}
              title={queueHint}
              onClick={() => setOpenQ((v) => !v)}
            >
              <ListMusic />
              Queue
              {activeQ > 0 && <b>{activeQ}</b>}
            </button>
            {openQ && (
              <>
                <div className="queue-shade" onClick={() => setOpenQ(false)} />
                <div
                  className="queue-panel"
                  role="dialog"
                  aria-label="Generation queue"
                >
                  <div className="row">
                    <h3>Queue</h3>
                    <small>{queue.length} jobs</small>
                  </div>
                  {!queue.length && (
                    <p>Nothing queued. Press Generate music to add a job.</p>
                  )}
                  <div className="row"><button onClick={()=>pauseQueue(!paused)}>{paused?"Resume queue":"Pause queue"}</button><button onClick={()=>enq(q=>q.filter(j=>j.status!=="done"))}>Clear done</button><select aria-label="Filter jobs" value={jobFilter} onChange={e=>filterJobs(e.target.value)}>{["All","Active","done","failed","interrupted","cancelled"].map(v=><option key={v}>{v}</option>)}</select></div>
                  {queue.filter(j=>jobFilter==="All"||jobFilter===j.status||(jobFilter==="Active"&&["running","queued"].includes(j.status))).sort((a,b)=>jobRank(a)-jobRank(b)).map((j) => (
                    <div className={"q-item " + j.status} key={j.id}>
                      <div className="q-main" title={j.data.prompt}>
                        <b>{j.data.title || j.data.model || "Untitled"}</b>
                        <small>
                          #{j.id.slice(-4)} · {j.data.model} · {time(j.data.duration || 0)} ·{" "}
                          {j.status}
                          {j.error && j.status === "failed"
                            ? " · " + j.error.slice(0, 70)
                            : ""}
                        </small>
                        {j.status==="running"&&<><small>{stageName(prog?.stage||status)||"Working…"}</small>{pct==null&&<div className="bar loading"><i/></div>}</>}
                        {j.status === "running" && pct != null && (
                          <div className="q-prog">
                            <div className="bar">
                              <i style={{ width: pct + "%" }} />
                            </div>
                            <small>
                              {pct}%
                              {etaSec != null ? " · ~" + fmtEta(etaSec) : ""}
                            </small>
                          </div>
                        )}
                      </div>
                      {j.status==="done" && tracks.includes(j.result)&&<><button title="Play take" onClick={()=>load(j.result,true,0)}><Play/></button><button title="Open in Visualizer" onClick={()=>visualize(j.result)}><Clapperboard/></button></>}
                      {j.status === "queued" && (
                        <>
                          <button
                            type="button"
                            className="plain"
                            title="Move up"
                            aria-label="Move job up"
                            onClick={() => shiftJob(j.id, -1)}
                          >
                            <ArrowUp />
                          </button>
                          <button
                            type="button"
                            className="plain"
                            title="Move down"
                            aria-label="Move job down"
                            onClick={() => shiftJob(j.id, 1)}
                          >
                            <ArrowDown />
                          </button>
                        </>
                      )}
                      {j.status === "queued" || j.status === "running" ? (
                        <button
                          type="button"
                          className="plain"
                          title="Cancel job"
                          aria-label="Cancel job"
                          onClick={() => cancelJob(j)}
                        >
                          <X />
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="plain"
                          title="Remove from list"
                          aria-label="Remove job"
                          onClick={() =>
                            enq((q) => q.filter((a) => a.id !== j.id))
                          }
                        >
                          <X />
                        </button>
                      )}
                    </div>
                  ))}
                  <div className="q-foot">
                    <button
                      type="button"
                      className="plain"
                      onClick={() =>
                        enq((q) =>
                          q.filter(
                            (j) =>
                              j.status === "queued" || j.status === "running",
                          ),
                        )
                      }
                    >
                      Clear finished
                    </button>
                    <button type="button" className="plain" onClick={cancelAll}>
                      Cancel all
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
          <button
            className="device"
            disabled={rendering}
            title={sys.gpu}
            onClick={() => settings(tab==="Speech"?"Preferences":"Engine & checks")}
          >
            <b className={busy && (!running||/load|prepar|init/i.test(prog?.stage||status))?"warming":running?"pulsing":sys.engine?"green":""} />{" "}
            {tab==="Speech"?"Speech setup":sys.engine ? "Local engine" : "Setup required"}
          </button>
        </div>
      </header>
      {palette&&<Commands mode={palette} close={()=>showPalette("")} actions={[
        ...["Music","SFX","Speech","Style Studio","Visualizer","Library","Settings","Models"].map(n=>[n,()=>go(n)]),
        ...modelOrder.map(j=>["Model · "+models[j],()=>{edit(profile(j));go(local[j]?"Music":"Models")}]),
        ...tracks.map(n=>["Play · "+n,()=>load(n)])]}/>}
      <main>
        {busy && (!openQ || !running) && (
          <div className="notice busy" role="status" aria-live="polite">
            <AudioLines />
            <div className="busy-info">
              <div className="row">
                <span>{stageName(prog?.stage || status) || "Working…"}</span>
                {pct != null && (
                  <small>
                    {pct}%
                    {etaSec != null ? " · ~" + fmtEta(etaSec) + " left" : ""}
                  </small>
                )}
                {queued > 0 && <small>· {queued} queued</small>}
              </div>
              {pct==null && <div className="bar loading"><i/></div>}
              {pct != null && (
                <div className="bar">
                  <i style={{ width: pct + "%" }} />
                </div>
              )}
            </div>
            {!["install", "diagnose", "maintenance"].includes(busy) && (
              transferring?cancelTransfer:<button onClick={() => call("stop")}>Stop</button>
            )}
          </div>
        )}
        {tab === "Speech" && (
          <Speech state={speech} setState={setSpeech} tracks={tracks} song={song}
            profile={performanceMode} ram={sys.ram} load={load} call={call} say={say} vram={sys.vram} busy={!!busy||moving||rendering}
            run={async(op,data)=>{
              if(op==="refresh")return refresh()
              if(!api||busy||moving||rendering)throw Error("Open BeatAura on Windows and wait for other jobs to finish.")
              work("speech")
              update("Preparing speech…")
              setProg(null)
              try{
                const result=await run("speech",{...data,op})
                if(result.track)await refresh()
                return result
              }finally{
                work("")
                update("")
                setProg(null)
              }
            }}/>
        )}
        {tab === "Visualizer" && (
          <Designer profile={performanceMode} loop={loop} repeat={repeat} motion={motion} setMotion={setMotion}
            audio={audio}
            song={song}
            tracks={tracks}
            load={load}
            importAudio={async () => {
              try {
                const data = await call("sound", { name: "", save: false });
                await refresh();
                const n = new TextDecoder().decode(data);
                if (n) await load(n, false, 0);
              } catch (e) {
                fail(e);
              }
            }}
            playing={playing}
            say={say}
            invoke={call}
            design={design}
            change={setDesign}
            videoBusy={videoBusy}
          />
        )}
        {tab === "SFX" && (
          <Effects transfer={transferring?cancelTransfer:null} undo={fxHistory} queueHint={queueHint} lastTake={lastTake} preview={loop=>{repeat(loop);load(lastTake,true,0)}}
            sys={sys}
            tracks={tracks}
            scan={scan}
            scanning={scanning}
            perform={perform}
            busy={busy}
            queue={addJobs}
            go={go}
            draft={fx}
            profile={performanceMode} setDraft={setFx}
          />
        )}
        {tab === "Style Studio" && (
          <Mixer styles={{items:styles,store:storeStyles,say}} mix={mix} setMix={setMix} send={sendStyle} />
        )}
        {tab === "Music" && (
          <form onSubmit={submit}>
            <section>
              <div className="row">
                <h2>Music</h2>{musicHistory}
                <select className="preset" aria-label="Quick Style Preset" value="" onChange={e=>{const style=styles.find(a=>a.key===e.target.value);if(!style)return go("Style Studio");setMix(style.d);edit({prompt:style.prompt,...styleFields(style.d)});say("Applied "+style.name)}}><option value="" disabled>Quick Style Preset</option>{styles.map(a=><option key={a.key} value={a.key}>{a.name}</option>)}<option value="+">Open Style Studio</option></select>
                <button type="button" onClick={() => project(false)}>
                  Open
                </button>
                <button type="button" onClick={() => project(true)}>
                  Save project
                </button>
                <select
                  className="preset"
                  value=""
                  aria-label="Load preset"
                  onChange={(e) => {
                    const p = presets[e.target.value];
                    if (p) {
                      if (Object.hasOwn(p, "lyrics")) savedLyrics.current = "";
                      set((v) => normalizeDraft({ ...v, ...p }));
                    }
                  }}
                >
                  <option disabled value="">
                    Presets
                  </option>
                  {presets.map((v, j) => (
                    <option key={j} value={j}>
                      {v.title || v.prompt.slice(0, 25) || v.model}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  title="Save preset"
                  aria-label="Save preset"
                  onClick={() => {
                    save([normalizeDraft(x), ...presets]);
                    say("Preset saved");
                  }}
                >
                  <Bookmark />
                </button>
              </div>
              {choose}
              {transferring?<div className="row"><small>{prog?.stage||status}</small>{cancelTransfer}</div>:missing.length>0&&<div className="row"><small>{x.model}</small><button type="button" className="downloadWeight" disabled={!!busy||moving} onClick={()=>perform("download",{files:missing})}><Download/>Download · {weightSize(missing)}</button></div>}
              <article>
                <div className="row">
                  <h3>
                    <MusicNotes />
                    {["Style prompt", "Caption", "Music style", "Caption"][i] ||
                      "Audio description"}
                  </h3>
                  <button
                    type="button"
                    className="plain"
                    onClick={() =>
                      edit(
                        examples
                          .filter((a) => a.prompt !== x.prompt)
                          .sort(() => Math.random() - 0.5)[0],
                      )
                    }
                  >
                    <Dices />
                    Inspire me
                  </button>
                </div>
                <textarea
                  required
                  maxLength={3000}
                  value={x.prompt}
                  onChange={(e) => edit({ prompt: e.target.value })}
                  placeholder={
                    i === 1
                      ? "Global metadata, vocal details, arrangement…"
                      : "Describe the genre, mood, instruments and vocal style…"
                  }
                />
                <div className="chips">
                  {[
                    "Lo-fi",
                    "Cinematic",
                    "Synthwave",
                    "Jazz",
                    "Ambient",
                    "Phonk",
                  ].map((s) => (
                    <button
                      type="button"
                      key={s}
                      onClick={() => edit({ prompt: addTag(x.prompt, s) })}
                    >
                      <Plus />
                      {s}
                    </button>
                  ))}
                </div>
              </article>
              {i >= 4 ? (
                <article>
                  <h3>Reference remix</h3>
                  <select
                    aria-label="Reference track"
                    value={x.reference}
                    onChange={(e) =>
                      edit({
                        reference: e.target.value,
                        denoise: e.target.value ? 0.6 : 1,
                      })
                    }
                  >
                    <option value="">No reference</option>
                    {tracks.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                  {x.reference ? (
                    <label>
                      Remix strength · {Math.round(x.denoise * 100)}%
                      <input
                        type="range"
                        min=".05"
                        max="1"
                        step=".01"
                        value={x.denoise}
                        onChange={(e) => edit({ denoise: +e.target.value })}
                      />
                    </label>
                  ) : (
                    <small>
                      Import audio in Library or send a melody from Style Studio.
                    </small>
                  )}
                  {x.cfg > 1 && (
                    <input
                      placeholder="Negative prompt"
                      value={x.negative}
                      onChange={(e) => edit({ negative: e.target.value })}
                    />
                  )}
                </article>
              ) : (
                <article className="lyrics">
                  <div className="row">
                    <h3>
                      <Mic2 />
                      Lyrics
                    </h3>
                    <Switch
                      theme="dark"
                      color={prefs.accent}
                      size="sm"
                      labelSide="left"
                      label="Instrumental"
                      checked={x.instrumental}
                      onChange={(v) => {
                        const cur = x.lyrics || "";
                        if (v) {
                          savedLyrics.current = isInstrumentalText(cur) ? "" : cur;
                          edit({
                            instrumental: true,
                            lyrics: instrumentalLyrics,
                          });
                        } else {
                          edit({
                            instrumental: false,
                            lyrics:
                              cur === instrumentalLyrics ||
                              /^\[instrumental\]$/i.test(cur.trim())
                                ? savedLyrics.current || ""
                                : cur,
                          });
                        }
                      }}
                    />
                  </div>
                  <textarea
                    ref={lyrics}
                    value={x.lyrics}
                    onChange={(e) => edit({ lyrics: e.target.value })}
                    placeholder={
                      x.instrumental
                        ? "Leave empty or add section tags like [Intro], [Verse]…"
                        : "Write or paste lyrics here…"
                    }
                  />
                  <div className="chips">
                    {["Intro", "Verse", "Chorus", "Bridge", "Outro"].map(
                      (s) => (
                        <button
                          type="button"
                          key={s}
                          onClick={() => {
                            let a = lyrics.current;
                            a.setRangeText(
                              (a.selectionStart ? "\n" : "") + "[" + s + "]\n",
                              a.selectionStart,
                              a.selectionEnd,
                              "end",
                            );
                            edit({ lyrics: a.value });
                            a.focus();
                          }}
                        >
                          [{s}]
                        </button>
                      ),
                    )}
                  </div>
                  <Lyrics
                    run={run}
                    say={say}
                    apply={(lyrics) => edit({ lyrics, instrumental: false })}
                  />
                </article>
              )}

            </section>
            <aside className="renderPanel">
              <div className="renderControls">
              <div className="row">
                <h3>
                  <SlidersHorizontal />
                  Generation settings
                </h3>
                <button
                  type="button"
                  title="Reset parameters"
                  aria-label="Reset parameters"
                  className="plain"
                  onClick={() => edit({
                    ...profile(i, x.files),
                    ...finishDefaults,
                    random: true,
                    seed: 0,
                    format: prefs.format,
                  })}
                >
                  <RotateCcw />
                </button>
              </div>
              <label className="field">
                Track name
                <input
                  maxLength={70}
                  value={x.title}
                  placeholder="Untitled"
                  onChange={(e) => edit({ title: e.target.value })}
                />
              </label>
              <div className="pair">
                {field(
                  "duration",
                  i ? "Max length (sec)" : "Duration (sec)",
                  null,
                  1,
                  [1000, 300, 900, 600, 180, 300, 47][i],
                  0.01,
                )}
                {field("format", "Format", ["flac", "wav", "mp3", "opus"])}
              </div>
              {i === 0 ? (
                <>
                  <div className="pair">
                    {field("bpm", "Tempo (BPM)", null, 10, 300)}
                    {field(
                      "key",
                      "Key",
                      ["major", "minor"].flatMap((q) =>
                        "C C# Db D D# Eb E F F# Gb G G# Ab A A# Bb B"
                          .split(" ")
                          .map((r) => r + " " + q),
                      ),
                    )}
                  </div>
                  <div className="pair">
                    {field("meter", "Beats per bar", ["2", "3", "4", "6"])}
                    <label className="field">Language<select value={x.language} onChange={e=>edit({language:e.target.value})}><option value="unknown">Auto</option>{Object.entries(languages).map(([code,name])=><option key={code} value={code}>{name}</option>)}</select></label>
                  </div>
                  {toggle("codes", "Generate audio codes")}
                </>
              ) : i === 2 ? (
                <>
                  {toggle("planning", "ABC planning")}
                  {x.planning &&
                    field("mode", "Planning mode", ["full", "melody"])}
                </>
              ) : i === 3 ? (
                <>
                  {toggle("planning", "Generate ABC score")}
                  <textarea
                    placeholder="Optional ABC score"
                    value={x.abc}
                    onChange={(e) => edit({ abc: e.target.value })}
                  />
                </>
              ) : null}
              <div className="pair">
                {field("batch", "Takes", null, 1, 8)}
                {toggle("tiled", "Tiled decode")}
              </div>

              {toggle("random", "Random seed")}<SeedLock d={x} set={edit}/>
              {!x.random &&
                field("seed", "Seed", null, 0, Number.MAX_SAFE_INTEGER)}
              <details>
                <summary>Advanced settings <small className="tag">{x.steps} steps · {x.sampler} · CFG {x.cfg}</small></summary>
                <div className="pair">
                  {field("steps", "Steps", null, 1, 200)}
                  {field("cfg", "CFG", null, 0, 100, 0.01)}
                  {field("sampler", "Sampler", samplers)}
                  {field("scheduler", "Scheduler", schedulers)}
                  {field("denoise", "Denoise", null, 0, 1, 0.01)}
                  {!i && field("shift", "Shift", null, 0, 100, 0.05)}
                  {i <= 3 && field("topK", "Top K", null, i === 0 ? 0 : 1, 100)}
                  {i === 0 &&
                    field("plannerCfg", "Planner CFG", null, 0, 20, 0.1)}
                  {i === 2 &&
                    field(
                      "penalty",
                      "Repetition penalty",
                      null,
                      0.01,
                      10,
                      0.01,
                    )}
                  {i === 3 && field("depth", "Loop depth", null, 1, 20)}
                  {i !== 1 &&
                    i <= 3 &&
                    field("topP", "Top P", null, 0.01, 1, 0.01)}
                  {i !== 1 &&
                    i <= 3 &&
                    field("temperature", "Temperature", null, 0, 2, 0.01)}
                </div>
                <button type="button" onClick={() => go("Models")}>
                  Choose weights
                </button>
              </details>
              <details className="project">
                <summary>Project artwork & versions</summary>
                <small>
                  Project files store settings, artwork, Style Studio and
                  references to library versions. Export audio separately.
                </small>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    const f = e.target.files[0];
                    if (!f) return;
                    if (f.size > 3000000)
                      return say("Choose artwork under 3 MB");
                    const r = new FileReader();
                    r.onload = () => setCover(r.result);
                    r.readAsDataURL(f);
                  }}
                />
                {cover && <img src={cover} width="90" alt="Cover" />}
                {versions.map((n) => (
                  <button
                    type="button"
                    disabled={!tracks.includes(n)}
                    key={n}
                    onClick={() => load(n)}
                  >
                    {n}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setVersions([]);
                    setCover("");
                  }}
                >
                  Clear project links
                </button>
              </details>
              <OutputOptions draft={x} set={edit} />
              </div>
              <Budget draft={x} files={x.files} sys={sys} set={edit}/><button title={queueHint} className="primary generate" formNoValidate={setup}>
                <AudioLines />
                {setup
                  ? "Set up generation"
                  : busy
                    ? "Add to queue"
                    : "Generate music"}
              </button>
            </aside>
          </form>
        )}
        {tab === "Settings" && (
          <div className="settingsLayout">
            <div className="settingsMenu" role="group" aria-label="Settings sections">
              <h2>Settings</h2>
              {[[Monitor,"Overview"],[Layers,"Models & runtime"],[SlidersHorizontal,"Preferences"],[Layers,"Engine & checks"],
                [HardDrive,"Storage"],[FolderOpen,"Folders"],[Compass,"Model guide"],[BookOpen,"User manual"]].map(([Icon,name])=>
                <button key={name} className={page===name ? "active" : ""} aria-pressed={page===name}
                  onClick={()=>settings(name)}><Icon/>{name}</button>)}
            </div>
            <section className={"settingsPage " + (page==="Overview" || page==="Engine & checks" ? "compactSpecs" : "")}>
            <div className="row">
              <h2>{page}</h2>
              {["Model guide","Storage"].includes(page) &&
              <button onClick={()=>go("Models")}><Layers/>Manage models</button>}
              {["Overview","Engine & checks"].includes(page) &&
              <button onClick={report}>
                <Copy />
                Copy report
              </button>}
            </div>
            {page==="Models & runtime" && (<section>
              {!sys.engine&&<article><div className="row"><h3>Get started</h3><button onClick={()=>settings("Model guide")}>Find a model for this PC</button><button disabled={!!busy} onClick={()=>perform("install",{})}>Install engine · allow 10 GB</button></div><small>Download weights below or use existing files. Install the engine once to generate audio.</small></article>}
              {transferring&&<div className="row transferStatus"><b>{prog?.stage||status}</b><small>{pct!=null?pct+"%":""}</small>{cancelTransfer}</div>}
              {[false,true].map(sound=><article key={String(sound)}><h3>{sound?"SFX models":"Music models"}</h3><div className="catalogGrid">
               {(sound?fxProfiles.map((_,j)=>j):modelOrder).map(j=>{
                const files=sound?stable(fxProfiles[j][1]):j===i?x.files:profile(j).files;
                const need=files.filter(n=>!sys.files[n]),ready=sys.engine&&!need.length;
                const pending=transferring&&downloading.every(n=>files.includes(n));
                return <div className="catalogCard" key={j}><b>{sound?fxProfiles[j][0]:models[j]}</b>
                 <small>{weightSize(files)} · ~{estimate(files)} GB VRAM est.</small>
                 <small>{pending?(prog?.stage?.startsWith("Downloading")?"Downloading · "+pct+"%":status):need.length?need.length+" missing · "+weightSize(need):ready&&(sound?fx.profile:i)===j?"✓ Active":"✓ Installed"}</small>
                 {pending?cancelTransfer:need.length?<button className="downloadWeight" disabled={!!busy||moving} onClick={()=>perform("download",{files:need})}><Download/>Download · {weightSize(need)}</button>:
                 <button disabled={!!busy} onClick={()=>{
                  if(sound)setFx(d=>({...d,profile:j,steps:null,cfg:null,scheduler:"",sampler:"",duration:Math.min(d.duration,30)}));else edit(profile(j,files));
                  if(ready)go(sound?"SFX":"Music");else perform("install",{})
                 }}>{ready?"Use model":"Install engine"}</button>}</div>
               })}</div></article>)}
            {choose}
            {sys.engine&&shared.length>0&&<div className="row"><small>External weights run in place.</small>
              <button disabled={!!busy||scanning} onClick={()=>perform("download",{files:shared,localize:true})}><Copy/>Optional copy · {weightSize(shared)}</button></div>}
            <article>
              <div className="row">
                <h3>Model files</h3>
                <button onClick={() => settings("Model guide",i)}><Compass/>Model guide</button>
                <button
                  title="Use smaller weights, tiled decoding and a shorter preview"
                  onClick={() => {
                    const files = defaults(i).files;
                    if (i === 0) {
                      files[0] = "acestep_v1.5_turbo.safetensors";
                      files[2] = "qwen_1.7b_ace15.safetensors";
                    }
                    if (i === 1)
                      files[0] = "minimax_music3_dit_int8_convrot.safetensors";
                    remember({ ...weights, [i]: files });
                    edit({
                      ...profile(i, files),
                      tiled: true,
                      codes: false,
                      duration: Math.min(x.duration, performanceMode.duration||30),
                    });
                    say("Memory saver applied");
                  }}
                >
                  Memory saver
                </button>
                <button onClick={() => go("SFX")}>SFX models</button>
                <button onClick={()=>go("Speech")}>Speech models</button>
                {transferring?cancelTransfer:missing.length ? (
                  <button
                    className="primary"
                    disabled={!!busy || moving}
                    onClick={() => perform("download", { files: missing })}
                  >
                    <Download />
                    Download{" "}
                    {size(missing.reduce((t, n) => t + catalog[n].size, 0))}
                  </button>
                ) : (
                  <button className="primary" disabled={!sys.engine} onClick={() => go("Music")}>
                    {sys.engine ? <><Check /> Use model</> : "Runtime required"}
                  </button>
                )}
              </div>
              {i === 0 && (
                <div className="chips">
                  {["Split weights", "All-in-one Turbo"].map((name, k) => (
                    <button
                      key={name}
                      className={(x.files.length === 1) === !!k ? "active" : ""}
                      onClick={() => {
                        const files = k
                          ? ["ace_step_1.5_turbo_aio.safetensors"]
                          : defaults(0).files;
                        remember({ ...weights, 0: files });
                        edit(profile(0, files));
                      }}
                    >
                      {name} · {weightSize(k ? ["ace_step_1.5_turbo_aio.safetensors"] : x.files.length===1 ? defaults(0).files : x.files)}
                    </button>
                  ))}
                </div>
              )}
              {x.files.map((n, j) => {
                const options =
                  i === 0 && x.files.length === 1
                    ? [n]
                    : names.filter((a) => compatible(i, j, a));
                return (
                  <div className="file" key={j}>
                    <div className="row">
                      <select
                        aria-label={"Weight " + (j+1) + " · " + catalog[n].category}
                        value={n}
                        onChange={(e) => {
                          const files = x.files.map((a, k) =>
                            k === j ? e.target.value : a,
                          );
                          remember({ ...weights, [i]: files });
                          edit({ ...profile(i, files), duration: x.duration });
                        }}
                      >
                        {options.map((a) => (
                          <option key={a} value={a}>{sys.files[a] ? "✓ " : ""}{a} · {bytes(catalog[a].size)}</option>
                        ))}
                      </select>
                      {sys.files[n]?<small>✓ Installed</small>:transferring&&downloading.includes(n)?cancelTransfer:
                        <button type="button" disabled={!!busy||moving} onClick={()=>perform("download",{files:[n]})}><Download/>Download</button>}
                    </div>
                    <button type="button" disabled={!!busy||moving} onClick={async()=>{
                      try {
                        const picked=await call("choose_model_weight")
                        if(!picked)return
                        if(catalog[picked.name]&&!catalog[picked.name].custom)throw Error("This filename belongs to the catalog. Scan its folder to use it.")
                        const entry={...picked,category:catalog[n].category,model:i,slot:j,custom:true}
                        customWeights[picked.name]=entry
                        catalog[picked.name]=entry
                        if(!names.includes(picked.name))names.push(picked.name)
                        localStorage.setItem("customWeights",JSON.stringify(customWeights))
                        const files=x.files.map((value,k)=>k===j?picked.name:value)
                        remember({...weights,[i]:files})
                        info(prev=>({...prev,files:{...prev.files,[picked.name]:picked.path}}))
                        edit(profile(i,files))
                        say("Added local weight. The engine will check compatibility when loaded.")
                      }catch(error){fail(error)}
                    }}><FolderOpen/>Use compatible file</button>
                    <small>
                      {catalog[n].category}
                    </small>
                  </div>
                );
              })}
            </article>
            <article>
              <details open={searching||undefined}><summary>External folders & scan</summary><div className="row">{searching ? <button onClick={()=>call("stop_search").catch(fail)}><X/>Stop drive scan</button> :
                <button disabled={scanning} onClick={searchDrives}><HardDrive/>Scan all drives</button>}
              <button onClick={() => scan()}>
                <RefreshCw />
                Rescan
              </button>
              <button
                onClick={async () => {
                  let f = await call("folder");
                  if (f) {
                    let a = [...new Set([...folders, f])];
                    paths(a);
                    scan(a);
                  }
                }}
              >
                <FolderPlus />
                Add folder
              </button>
</div>
              <p>
                BeatAura checks its own models, ComfyUI, Downloads and added folders first.
                A background search checks other folders on local drives.
                Matching files run in place. No copy is required.
              </p>
              {folders.map((f) => (
                <div key={f} className="row">
                  {f}
                  <button
                    onClick={() => {
                      let next = folders.filter((a) => a !== f);
                      paths(next);
                      scan(next);
                    }}
                  >
                    Forget
                  </button>
                </div>
              ))}</details>
            </article>
          </section>
        )}
            {page==="User manual" && <Manual settings={settings} go={go}/>}
            {page==="Model guide" && <ModelGuide sys={sys} models={models} local={local}
              defaults={defaults} compatible={compatible} bytes={bytes} selected={guideChoice}
              open={(j,files)=>{
                if (j===8) return go("Library");
                if (j===7) {
                  setFx(d=>({...d,profile:files[0].includes("_base.")?1:0,steps:null,cfg:null,sampler:"",scheduler:"",duration:Math.min(30,d.duration)}));
                  return go("SFX");
                }
                remember({...weights,[j]:files}); edit(profile(j,files)); go("Models");
              }}/>}
            {page==="Overview" && <>
              <div className="row quickLinks">
                <button onClick={()=>settings("Model guide")}><Compass/>Find a model for this PC</button>
                <button onClick={()=>settings("User manual")}><BookOpen/>Get started</button>
                <button onClick={()=>settings("Engine & checks")}><Layers/>{installed.length} complete model sets · {sys.engine ? "Engine ready" : "Setup required"}</button>
              </div>
            {api && <article><ResourceStats call={call} bytes={bytes} vram={sys.vram} storage={usage}/></article>}
            <article>
              <div className="row">
                <h3>
                  <Monitor />
                  This PC
                </h3>
                <em className={sys.engine ? "" : "warn"}>
                  {sys.engine ? "Ready" : "Setup required"}
                </em>
              </div>
              {[
                [
                  "Graphics",
                  sys.gpu &&
                    sys.gpu +
                      (sys.vram
                        ? ` · ${sys.vram} MB VRAM`
                        : "") +
                      (sys.driver ? ` · driver ${sys.driver}` : ""),
                ],
                [
                  "Processor",
                  sys.cpu &&
                    sys.cpu + (sys.cores ? ` · ${sys.cores} threads` : ""),
                ],
                [
                  "Memory",
                  sys.ram &&
                    `${sys.ram} GB total`,
                ],
                [
                  "Storage",
                  sys.free &&
                    `${bytes(sys.free)} free of ${bytes(sys.total || 0)}`,
                ],
                ["Windows", sys.os],
              ].map(([k, v]) => (
                <div className="file" key={k}>
                  {k}
                  <small>{v || "Scanning…"}</small>
                </div>
              ))}
            </article>
            </>}
            {page==="Engine & checks" && <>
              <article>
                <div className="row">
                  <h3>
                    <Layers />
                    Runtime
                  </h3>
                  <em className={sys.engine ? "" : "warn"}>
                    {sys.engine ? "Installed" : "Not installed"}
                  </em>
                </div>
                {[
                  ["Engine", sys.engine || "Not installed"],
                  [
                    "Python",
                    sys.pyver &&
                      sys.pyver + (sys.torch ? " · private env" : ""),
                  ],
                  [
                    "PyTorch",
                    sys.torch &&
                      sys.torch + (sys.cuda ? ` · CUDA ${sys.cuda}` : " · CPU"),
                  ],
                  [
                    "Model files",
                    `${Object.keys(sys.files || {}).length} of ${names.length} found`,
                  ],
                  ["Model storage", sys.folder],
                ].map(([k, v]) => (
                  <div className="file" key={k}>
                    {k}
                    <small>{v || "Not installed"}</small>
                  </div>
                ))}
                <div className="row">
                  <button onClick={() => go("Models")}>
                    <Layers />
                    Manage models
                  </button>
                  <button
                    onClick={() => showLog("setup")}
                    disabled={!api}
                    title="View setup log"
                  >
                    <FileText />
                    Setup log
                  </button>
                </div>
              </article>
            <article>
              <div className="row">
                <h3>
                  <Activity />
                  Diagnostics
                </h3>
                <button
                  onClick={diagnose}
                  disabled={!api || busy === "diagnose"}
                >
                  <Activity />
                  {busy === "diagnose" ? "Checking…" : "Run diagnostics"}
                </button>
              </div>
              {diag ? (
                <div className="diag">
                  {diag.map((d, k) => (
                    <div
                      className={"diag-item " + (d.ok ? "ok" : "bad")}
                      key={k}
                    >
                      {d.ok ? <Check /> : <X />}
                      <span>{d.text}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p>
                  Checks the runtime files, PyTorch and CUDA, selected model
                  weights, free disk space and folder permissions.
                </p>
              )}
            </article>
            </>}
            {page==="Storage" &&
              <article>
                <div className="row">
                  <h3>
                    <HardDrive />
                    Disk space
                  </h3>
                  {usage && <small>{bytes(usage.total)} total</small>}
                </div>
                {usage ? (
                  [
                    ["Application", usage.binary],
                    ["Runtime", usage.runtime-(usage.cache||0)],["Cache",usage.cache||0],
                    ["Models", usage.models],
                    ["Library", usage.library],
                    ["Logs", usage.logs],
                    ["Other", usage.other],
                  ].map(([k, v]) => (
                    <div className="meter-row" key={k}>
                      <div className="row">
                        <span>{k}</span>
                        <small>{bytes(v)}</small>
                      </div>
                      <div className="meter">
                        <i
                          style={{
                            width:
                              Math.max(
                                usage.total ? (v / usage.total) * 100 : 0,
                                v ? 1.5 : 0,
                              ) + "%",
                          }}
                        />
                      </div>
                    </div>
                  ))
                ) : (
                  <small>Calculating usage…</small>
                )}
                <div className="row">
                  <button
                    onClick={() =>
                      call("open_folder", { path: dirs?.root || "" }).catch(
                        fail,
                      )
                    }
                  >
                    <FolderOpen />
                    Data folder
                  </button>
                  <button
                    onClick={() => showLog("engine")}
                    disabled={!api}
                    title="View engine log"
                  >
                    <FileText />
                    Engine log
                  </button>
                  <button
                    onClick={clearLogs}
                    disabled={!api || !usage?.logs}
                    title="Delete setup and engine logs"
                  >
                    <Trash2 />
                    Clear logs
                  </button>
                </div>
                <div className="maintenance"><h3>Danger zone</h3>
                  <div className="row">
                    {usage && <ModelRemoval managed={usage.managed} found={sys.files || {}} bytes={bytes}
                      blocked={maintenanceBlocked || confirmEngine} remove={deleteModels}/>}
                    <button disabled={maintenanceBlocked} onClick={() => cleanRuntime(false)}>
                      <Trash2 /> Clear cache
                    </button>
                    <button className="danger" disabled={maintenanceBlocked || confirmEngine || (!sys.engine && !usage?.runtime)}
                      onClick={() => setConfirmEngine(true)}>
                      Remove generation engine
                    </button>
                  </div>
                  <small>Clear cache removes setup archives and cached Python code. Models and unfinished model downloads stay in place.</small>
                  {confirmEngine && (
                    <div role="group" aria-label="Confirm engine removal" className="engineConfirm">
                      <b>Remove the generation engine from this PC?</b>
                      <p>This removes BeatAura’s private Python environment, audio dependencies, inference code and setup tools. Your models, songs, projects and settings stay on disk.</p>
                      <p>Music and SFX generation will be unavailable until you reinstall the runtime in Models.</p>
                      <small>{dirs?.root || sys.home}</small>
                      <div className="row">
                        <button autoFocus onClick={() => setConfirmEngine(false)}>Cancel</button>
                        <button className="danger" disabled={maintenanceBlocked} onClick={() => cleanRuntime(true)}>
                          Confirm removal
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </article>}
            {page==="Folders" && <>
              <article><h3>Storage & directories</h3><small>The engine, logs, cache and managed models move together. External weights stay where they are.</small>
              {[["Models","Models"],["Library","Library"],["Runtime","Engine and tools"],["Cache","Runtime cache"],["Logs","Engine and tools"]].map(([name,location])=>{
                const folder=name==="Library"?dirs?.library:dirs?.locations?.find(([title])=>title===location)?.[1]
                return <div key={name} className="directory"><b>{name}</b><small title={folder}>{folder||"Created on first use"}</small>
                <button disabled={!folder} onClick={()=>call("open_folder",{path:folder}).catch(fail)}>Open</button>
                <button disabled={maintenanceBlocked} onClick={name==="Library"?changeLibrary:changeRoot}>{name==="Library"?"Change":"Change root"}</button></div>
              })}</article>
            <article>
              <h3>Additional locations</h3>
              <div className="folderLinks">
                {dirs?.locations?.filter(([label])=>!["Models","Engine and tools","Runtime cache"].includes(label)).map(([label,path]) =>
                  <button key={label} title={path} onClick={() => call("open_folder",{path}).catch(fail)}>
                    <FolderOpen/>{label}
                  </button>)}
              </div>
              {external.length>0 && <div className="file">
                <div className="row">
                  <b>External model files · {external.length}</b>
                  <span className="grow"/>
                  <button disabled={maintenanceBlocked || !sys.engine} onClick={()=>perform("download",{files:external,localize:true})}>
                    <Copy/> Copy all to BeatAura · {weightSize(external)}
                  </button>
                </div>
                <small>Copy detected files, including ComfyUI weights, to the Models folder. Originals stay in place.
                  {!sys.engine && " Install the runtime first."}</small>
                <div className="folderLinks">
                  {[...new Set(external.map(n=>sys.files[n].slice(0,sys.files[n].lastIndexOf("\\"))))].map(path=>
                    <button title={path} key={path} onClick={()=>call("open_folder",{path}).catch(fail)}><FolderOpen/>{path.split("\\").slice(-2).join(" / ")}</button>)}
                </div>
              </div>}
              <div className="file">
                <div className="row">
                  <b>Music library</b>
                  <span className="grow" />
                  <button
                    onClick={() =>
                      call("open_folder", {
                        path: dirs?.library || sys.library || "",
                      }).catch(fail)
                    }
                  >
                    <FolderOpen />
                    Open
                  </button>
                  <button
                    onClick={changeLibrary}
                    disabled={!api || !!busy || activeQ > 0}
                  >
                    <FolderPlus />
                    Change
                  </button>
                </div>
                <small>{dirs?.library || sys.library || "…"}</small>
                {oldLib && oldLib !== (dirs?.library || "") && (
                  <div className="row lib-move">
                    <small>Tracks are still in {oldLib}</small>
                    <button onClick={moveOldTracks}>
                      <Upload />
                      Copy tracks
                    </button>
                    <button className="plain" onClick={() => setOldLib("")}>
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
              <div className="file">
                <div className="row">
                  <b>Data folder</b>
                  <small className="tag">
                    {dirs?.portable ? "portable · app folder" : dirs?.installed ? "installation folder" : "app data"}
                  </small>
                  <span className="grow" />
                  <button
                    onClick={() =>
                      call("open_folder", { path: dirs?.root || "" }).catch(
                        fail,
                      )
                    }
                  >
                    <FolderOpen />
                    Open
                  </button>
                  <button
                    onClick={changeRoot}
                    disabled={!api || moving || !!busy || activeQ > 0}
                  >
                    <HardDrive />
                    {moving ? "Copying…" : "Change"}
                  </button>
                </div>
                <small>{dirs?.root || "…"}</small>
                <p>
                  Change the data folder to copy
                  the engine, models and default library to an empty folder. BeatAura switches on reload. The originals stay in place.
                </p>
              </div>
            </article>
            </>}
            {page==="Preferences" &&
            <article>
              <h3>
                <SlidersHorizontal />
                Playback and creation
              </h3>
              <label className="field">Performance profile
                <select value={prefs.performance} onChange={e=>setPref("performance",e.target.value)}>
                  {["Auto","4 GB","8 GB","12 GB","Full"].map(value=><option key={value}>{value}</option>)}
                </select>
              </label>
              <small>{[sys.cpu,sys.ram&&sys.ram+" GB RAM",sys.gpu,sys.vram&&sys.vram+" MB dedicated VRAM"].filter(Boolean).join(" · ")}</small>
              <small>{performanceMode.threads
                ? performanceMode.tier+" · "+performanceMode.threads+" CPU threads · "+performanceMode.fps+" FPS preview · Shorter defaults for new drafts."
                : "Full performance · Standard previews and model defaults."} Export settings are independent.</small>
              <div className="prefs">
                {prefToggle("onTop", "Always on top")}
                {prefToggle("notify", "Notify when a render finishes")}
                {prefToggle("autoplay", "Play track when a render finishes")}
                {prefToggle("autoNext", "Play the next track automatically")}
                {prefToggle("resume", "Resume tracks at the last position")}
                {prefToggle("autoSelect", "Select an installed model after scanning")}
                {prefToggle("showWeights", "Show weight filenames in Music")}
                {prefToggle("confirmDelete", "Ask before deleting tracks")}
              </div>
              <div className="row pref-row">
                <label className="field">
                  New track format
                  <select
                    value={prefs.format}
                    onChange={(e) => setPref("format", e.target.value)}
                  >
                    {["flac", "wav", "mp3", "opus"].map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                </label>
                <div className="field">
                  <label>Theme preset<select value={prefs.theme} onChange={e=>pref({...prefs,theme:e.target.value,accent:accents[[0,3,2,0][e.target.selectedIndex]]})}>{["Studio Dark","Midnight Slate","Amber Vinyl","OLED Pure Black"].map(n=><option key={n}>{n}</option>)}</select></label>
                  Accent color
                  <div className="swatches">
                    {accents.map((c) => (
                      <button
                        type="button"
                        key={c}
                        className={
                          "swatch" + (prefs.accent === c ? " active" : "")
                        }
                        style={{ background: c }}
                        title={c}
                        aria-label={"Accent color " + c}
                        aria-pressed={prefs.accent === c}
                        onClick={() => setPref("accent", c)}
                      />
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  className="plain"
                  onClick={() => {
                    pref(defaultPrefs);
                    edit({ format: defaultPrefs.format });
                    say("Preferences reset");
                  }}
                >
                  <RotateCcw />
                  Reset preferences
                </button>
              </div>
            </article>}
            {log.which && (
              <div
                className="log-shade"
                onClick={(e) => {
                  if (e.target === e.currentTarget)
                    setLog({ which: "", text: "" });
                }}
              >
                <div
                  className="log-panel"
                  role="dialog"
                  aria-label={
                    log.which === "setup" ? "Setup log" : "Engine log"
                  }
                >
                  <div className="row">
                    <h3>
                      <FileText />
                      {log.which === "setup" ? "Setup log" : "Engine log"}
                    </h3>
                    <button
                      className="plain"
                      onClick={() => showLog(log.which)}
                      title="Reload log"
                    >
                      <RefreshCw />
                      Reload
                    </button>
                    <button
                      className="plain"
                      onClick={() => setLog({ which: "", text: "" })}
                      title="Close log"
                    >
                      <X />
                    </button>
                  </div>
                  <pre className="log">
                    {log.text || "No log recorded yet."}
                  </pre>
                </div>
              </div>
            )}
            </section>
          </div>
        )}
        {tab === "Library" && (
          <section className={"library" + (dropping ? " dropping" : "")}>
            <div className="row lib-head">
              <h2>Library</h2>
              <small className="lib-stats">
                {view.length} of {tracks.length} tracks · {bytes(totalLib)}
                {fav.length ? ` · ${fav.length} favorites` : ""}
              </small>
              <button
                onClick={() => exportLibrary()}
                disabled={!api || !tracks.length || exporting}
                title="Save all library tracks to a zip archive"
              >
                <Download />
                {exporting ? "Exporting…" : "Export zip"}
              </button>
              <button onClick={importAudio} disabled={!api}>
                <Upload />
                Import audio
              </button>
            </div>
            {song && (
              <Tools visualize={visualize}
                song={song}
                len={len}
                pos={pos}
                tracks={tracks}
                play={load}
                task={(action, data) =>
                  sys.engine ? perform(action, data) : go("Models")
                }
                busy={busy}
                sys={sys}
                remix={remix}
                compare={compare}
                setCompare={setCompare}
              />
            )}
            <small className="lib-drop">
              {dropping
                ? "Drop audio files or folders to import"
                : "Tip: drop audio files or folders anywhere in the app to import"}
            </small>
            <div className="row chips">{["All","Music","SFX"].map(v=><button key={v} className={kind===v?"active":""} onClick={()=>setKind(v)}>{v}</button>)}
            <select aria-label="Playlist" value={playlist} onChange={e=>setPlaylist(e.target.value)}><option value="">All playlists</option>{Object.keys(playlists).map(k=><option key={k}>{k}</option>)}</select></div>
            {!tracks.length&&<article><Library/> Your library is empty. Import audio or <button onClick={()=>go("Music")}>Create your first song</button></article>}
            <div className="row lib-tools">
              <input
                placeholder="Search tracks"
                value={filter}
                onChange={(e) => search(e.target.value)}
              />
              {filter && (
                <button
                  className="plain"
                  title="Clear search"
                  aria-label="Clear search"
                  onClick={() => search("")}
                >
                  <X />
                </button>
              )}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort tracks"
                title="Sort tracks"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="name">Name A–Z</option>
                <option value="size">Largest file</option>
              </select>
              <select
                value={fmt}
                onChange={(e) => setFmt(e.target.value)}
                aria-label="Filter by format"
                title="Filter by format"
              >
                <option value="all">All formats</option>
                {exts.map((e) => (
                  <option key={e} value={e}>
                    {e.toUpperCase()}
                  </option>
                ))}
              </select>
              <button
                className={liked ? "active" : ""}
                aria-label="Show favorites only"
                title="Show favorites only"
                aria-pressed={liked}
                onClick={() => only(!liked)}
              >
                <Heart />
                Favorites
              </button>
              <button
                className={manage ? "active" : ""}
                title="Select multiple tracks"
                aria-pressed={manage}
                onClick={() => {
                  setManage((v) => !v);
                  setPicked([]);
                  setAskDel("");
                }}
              >
                <Check />
                Select
              </button>
            </div>
            {manage && (
              <div className="row sel-bar">
                <small>{picked.length} selected</small>
                <input style={{width:130}} placeholder="Playlist name" list="lists" value={playlistName} onChange={e=>typePlaylist(e.target.value)}/><datalist id="lists">{Object.keys(playlists).map(n=><option key={n}>{n}</option>)}</datalist>
                <button disabled={!picked.length||!playlistName.trim()} onClick={()=>{const key=playlistName.trim();saveLists({...playlists,[key]:[...new Set([...(Object.hasOwn(playlists,key)?playlists[key]:[]),...picked])]});say("Added to "+key)}}>Add to playlist</button>
                <button
                  disabled={!picked.length || exporting}
                  onClick={() => exportLibrary(picked)}
                >
                  Export selected
                </button>
                <select
                  aria-label="Convert format"
                  style={{ width: 85 }}
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                >
                  {["mp3", "wav", "opus", "flac"].map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
                <button
                  disabled={!picked.length || !!busy}
                  onClick={async () => {
                    if (!sys.engine) return go("Models");
                    const dest = await call("folder");
                    if (dest)
                      perform("convert", {
                        format,
                        dest,
                        names: picked,
                        meta: Object.fromEntries(
                          picked.map((n) => [n, history[n]]),
                        ),
                      });
                  }}
                >
                  Convert
                </button>
                <button
                  className="plain"
                  onClick={() =>
                    setPicked(
                      picked.length === view.length && view.length
                        ? []
                        : [...view],
                    )
                  }
                >
                  {picked.length === view.length && view.length
                    ? "Clear selection"
                    : "Select all shown"}
                </button>
                <span className="grow" />
                <button
                  disabled={!picked.length}
                  onClick={() => {
                    star((f) => [...new Set([...f, ...picked])]);
                    say(
                      `Favorited ${picked.length} track${picked.length === 1 ? "" : "s"}`,
                    );
                  }}
                >
                  <Heart />
                  Favorite
                </button>
                {askDel === "__bulk__" ? (
                  <>
                    <button className="danger" onClick={deletePicked}>
                      <Trash2 />
                      Delete {picked.length}
                    </button>
                    <button className="plain" onClick={() => setAskDel("")}>
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    className="danger"
                    disabled={!picked.length}
                    onClick={() => setAskDel("__bulk__")}
                  >
                    <Trash2 />
                    Delete
                  </button>
                )}
                <button
                  className="plain"
                  onClick={() => {
                    setManage(false);
                    setPicked([]);
                    setAskDel("");
                  }}
                >
                  Done
                </button>
              </div>
            )}
            {!tracks.length && (
              <article className="empty">
                <h3>Your library is empty</h3>
                <p>Generate music or import an audio file to play it here.</p>
                <div className="row">
                  <button className="primary" onClick={() => go("Music")}>
                    <AudioLines />
                    Music
                  </button>
                  <button onClick={importAudio} disabled={!api}>
                    <Upload />
                    Import audio
                  </button>
                </div>
              </article>
            )}
            {!!tracks.length && !view.length && (
              <article className="empty">
                <h3>No tracks match</h3>
                <p>Try another search or clear the active filters.</p>
                <div className="row">
                  <button
                    onClick={() => {
                      search("");
                      only(false);
                      setFmt("all");
                    }}
                  >
                    Clear filters
                  </button>
                </div>
              </article>
            )}
            {view.map((n) => {
              const m = libInfo[n] || {},
                ext = (m.ext || n.split(".").pop() || "").toUpperCase(),
                h = history[n],
                isPicked = picked.includes(n),
                active = song === n;
              return (
                <article
                  className={
                    "track" +
                    (active ? " playing" : "") +
                    (isPicked ? " picked" : "")
                  }
                  key={n}
                >
                  <div className="row">
                    {manage && (
                      <button
                        className={"pick" + (isPicked ? " on" : "")}
                        aria-label={(isPicked ? "Unselect " : "Select ") + n}
                        aria-pressed={isPicked}
                        onClick={() => togglePick(n)}
                      >
                        {isPicked && <Check />}
                      </button>
                    )}
                    <button
                      onClick={() =>
                        active
                          ? playing
                            ? audio.current.pause()
                            : audio.current.play().catch(fail)
                          : load(n)
                      }
                      title={active && playing ? "Pause track" : "Play track"}
                      aria-label={(active && playing ? "Pause " : "Play ") + n}
                    >
                      {active && playing ? <Pause /> : <Play />}
                    </button>
                    <div className="track-main">
                      {renaming === n ? (
                        <input
                          className="rename"
                          autoFocus
                          value={renameVal}
                          maxLength={80}
                          aria-label="New track name"
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => setRenameVal(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") e.currentTarget.blur();
                            if (e.key === "Escape") {
                              escRef.current = true;
                              e.currentTarget.blur();
                            }
                          }}
                          onBlur={() => {
                            if (escRef.current) {
                              escRef.current = false;
                              setRenaming("");
                              return;
                            }
                            renameTrack(n);
                          }}
                        />
                      ) : (
                        <h3 title={n}>{n}</h3>
                      )}
                      <small>
                        {[
                          m.size ? bytes(m.size) : "",
                          m.modified ? day(m.modified) : "",
                          h?.model,
                          active ? (playing ? "Now playing" : "Paused") : "",
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                    </div>
                    <span className="tag">{ext}{h?.bpm&&!h.effect?" · "+h.bpm+" BPM · "+h.key:""}</span>
                    <button title="Open in Visualizer" onClick={()=>visualize(n)}><Clapperboard/></button>
                    {h && (
                      <button
                        className="plain"
                        title="Prompt and settings"
                        aria-label={
                          expanded === n ? "Hide details" : "Show details"
                        }
                        aria-expanded={expanded === n}
                        onClick={() => setExpanded(expanded === n ? "" : n)}
                      >
                        {expanded === n ? <ChevronUp /> : <ChevronDown />}
                      </button>
                    )}
                    <button
                      title="Favorite"
                      aria-label="Toggle favorite"
                      aria-pressed={fav.includes(n)}
                      onClick={() => toggleFav(n)}
                    >
                      <Heart weight={fav.includes(n) ? "fill" : "duotone"} />
                    </button>
                    <button
                      title="Show in folder"
                      aria-label={"Show " + n + " in folder"}
                      onClick={() =>
                        call("reveal_track", { name: n }).catch(fail)
                      }
                    >
                      <FolderOpen />
                    </button>
                    <button
                      title="Save as"
                      aria-label="Save a copy"
                      onClick={() =>
                        call("sound", { name: n, save: true }).catch(fail)
                      }
                    >
                      <Download />
                    </button>
                    <button
                      title="Rename"
                      aria-label={"Rename " + n}
                      onClick={() => {
                        escRef.current = false;
                        setAskDel("");
                        setRenaming(n);
                        setRenameVal(n.replace(/\.[^.]+$/, ""));
                      }}
                    >
                      <Pencil />
                    </button>
                    {askDel === n ? (
                      <>
                        <button
                          className="danger"
                          onClick={() => deleteTrack(n)}
                        >
                          <Trash2 />
                          Delete
                        </button>
                        <button className="plain" onClick={() => setAskDel("")}>
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        title="Delete"
                        aria-label={"Delete " + n}
                        onClick={() =>
                          prefs.confirmDelete ? setAskDel(n) : deleteTrack(n)
                        }
                      >
                        <Trash2 />
                      </button>
                    )}
                  </div>
                  {expanded === n && h && (
                    <div className="track-more">
                      <div className="row">
                        <b>{h.model}</b>
                        <small>
                          {[
                            h.duration + "s",
                            h.format,
                            h.random ? "random seed" : "seed " + h.seed,
                            h.instrumental ? "instrumental" : "vocals",
                          ].join(" · ")}
                        </small>
                        <span className="grow" />
                        <button
                          className="plain"
                          onClick={() => {
                            if(Array.isArray(h.styleMix?.notes)&&h.styleMix.notes.length===16&&["A minor","C major","D major","E minor"].includes(h.styleMix.scale))setMix(h.styleMix);
                            if (h.effect) {
                              setFx({
                                ...h.effect,
                                random: false,
                                seed: h.seed,
                                batch: 1,
                              });
                              go("SFX");
                              return;
                            }
                            savedLyrics.current = "";
                            set(normalizeDraft({ ...h, random: false }));
                            go("Music");
                          }}
                        >
                          <RotateCcw />
                          Reuse settings
                        </button>
                      </div>
                      {h.prompt && (
                        <div className="more-block">
                          <div className="row">
                            <small>Prompt</small>
                            <span className="grow" />
                            <button
                              className="plain"
                              onClick={() =>
                                navigator.clipboard
                                  ?.writeText(h.prompt)
                                  .then(() => say("Prompt copied"))
                                  .catch(() => {})
                              }
                            >
                              <Copy />
                              Copy
                            </button>
                          </div>
                          <p>{h.prompt}</p>
                        </div>
                      )}
                      {h.lyrics && !h.instrumental && (
                        <div className="more-block">
                          <small>Lyrics</small>
                          <p className="pre">{h.lyrics}</p>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </section>
        )}
      </main>
      <footer>
        <audio
          ref={audio}
          onTimeUpdate={(e) => seek(e.target.currentTime)}
          onLoadedMetadata={(e) => {
            const d = e.target.duration || 0;
            length(d);
            if (pendingPos.current > 0 && pendingPos.current < d)
              e.target.currentTime = pendingPos.current;
            pendingPos.current = 0;
          }}
          onPlay={() => play(true)}
          onPause={(e) => {
            play(false);
            if (song && e.target.currentTime > 0)
              rememberPos(song, e.target.currentTime);
          }}
          loop={loop}
          onEnded={() => {
            if (tab === "Visualizer") return;
            if (song) rememberPos(song, 0);
            if (prefs.autoNext) skip(1);
          }}
        />
        <Music2 className="cover" />
        <div className="title" onContextMenu={e=>{e.preventDefault();if(song)showMenu(!menu)}}>
          {song || "No track selected"}
          <small>
            {song
              ? [
                  history[song]?.model || "Local audio",
                  history[song]?.bpm ? history[song].bpm + " BPM" : "",
                  history[song]?.key,
                ]
                  .filter(Boolean)
                  .join(" · ")
              : "BeatAura"}
          </small>
        </div>
        {song&&<div className="quickTrack"><button title="Track actions" onClick={()=>showMenu(!menu)}><ChevronUp/></button>
        {menu&&<div className="trackMenu"><button disabled={rendering} onClick={()=>visualize(song)}>Open in Visualizer</button><button disabled={rendering} onClick={()=>{search(song);setPlaylist("");setKind("All");only(false);setFmt("all");go("Library")}}>Reveal in Library</button></div>}</div>}
        {compare&&compare!==song&&tracks.includes(compare)&&<button onClick={()=>{setCompare(song);load(compare,true,pos)}}>A/B</button>}
        <button
          onClick={() => skip(-1)}
          title="Previous"
          aria-label="Previous track"
        >
          <SkipBack />
        </button>
        <button
          className="round"
          title={playing ? "Pause (Space)" : "Play (Space)"}
          aria-label={playing ? "Pause" : "Play"}
          onClick={() =>
            song
              ? playing
                ? audio.current.pause()
                : audio.current.play().catch(fail)
              : view.length || tracks.length
                ? load(view[0] || tracks[0])
                : go("Library")
          }
        >
          {playing ? <Pause /> : <Play fill="currentColor" />}
        </button>
        <button onClick={() => skip(1)} title="Next" aria-label="Next track">
          <SkipForward />
        </button>
        <b>{time(pos)}</b>
        <Waveform
          peaks={peaks}
          pos={pos}
          len={len}
          seek={(v) => {
            audio.current.currentTime = v;
          }}
        />
        {time(len)}
        <button
          className={prefs.shuffle ? "active" : ""}
          title="Shuffle"
          aria-label="Shuffle"
          aria-pressed={prefs.shuffle}
          onClick={() => pref((p) => ({ ...p, shuffle: !p.shuffle }))}
        >
          <Shuffle />
        </button>
        <button
          className={loop ? "active" : ""}
          title="Repeat"
          aria-label="Repeat"
          aria-pressed={loop}
          onClick={() => repeat(!loop)}
        >
          <Repeat />
        </button>
        <button
          className={prefs.muted ? "active" : ""}
          title={prefs.muted ? "Unmute (M)" : "Mute (M)"}
          aria-label={prefs.muted ? "Unmute" : "Mute"}
          aria-pressed={prefs.muted}
          onClick={() => pref((p) => ({ ...p, muted: !p.muted }))}
        >
          {prefs.muted || prefs.volume === 0 ? <VolumeX /> : <Volume2 />}
        </button>
        <input
          type="range"
          aria-label="Volume"
          min="0"
          max="1"
          step=".01"
          value={prefs.volume}
          onChange={(e) =>
            pref((p) => ({ ...p, volume: +e.target.value, muted: false }))
          }
        />
      </footer>
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div className="toast" key={t.id}>
            <span>{t.text}</span>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setToasts((a) => a.filter((x) => x.id !== t.id))}
            >
              <X />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
createRoot(document.getElementById("root")).render(
  <Boundary>
    <IconContext.Provider value={{ weight: "duotone" }}><App /></IconContext.Provider>
  </Boundary>,
);

