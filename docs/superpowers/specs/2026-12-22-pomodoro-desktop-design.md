# Pomodoro Desktop App — Design Specification

**Date:** 2026-12-22
**Status:** Draft for review
**Platform:** Windows Desktop (Tauri v2 + React + TypeScript + Vite)

## 1. Overview & Goals

Build a lightweight, offline-first Windows desktop Pomodoro application featuring a sleek glassmorphic dark-mode dashboard, customizable Focus / Short Break / Long Break durations, and a multi-channel nature sound mixer powered by authentic real-world field recordings.

### Core Goals
- **Low footprint:** Runs natively via Tauri v2 (WebView2) instead of bundling Chromium, keeping memory usage low while staying open all day.
- **Distraction-free focus experience:** Drift-free wall-clock timer paired with a calm, mode-reactive dark glassmorphic interface.
- **Authentic ambient audio:** Mixable real-world nature recordings bundled directly in the app for 100% offline, gapless looping playback.
- **Zero-friction persistence:** Remembers timer settings, sound levels, and preferences locally without requiring an account or network access.

### Non-Goals
- No cloud sync, user accounts, or telemetry.
- No task manager, Kanban board, or analytics dashboard in this version.
- No synthesized/AI-generated noise substitutes for the nature sound channels.

---

## 2. UI Layout & User Experience

### Window & Aesthetic
- **Shell:** Custom frameless title bar (`decorations: false` in Tauri) with native window controls (Minimize, Maximize/Restore, Close) and drag region.
- **Dimensions:** Default `920 × 620` px, resizable down to a minimum of `720 × 520` px.
- **Visual Style:**
  - Deep obsidian/midnight dark canvas (`#090b12` base).
  - Subtle animated ambient radial gradients that shift smoothly according to the active timer mode:
    - **Focus:** Indigo / violet glow.
    - **Short Break:** Emerald / teal glow.
    - **Long Break:** Amber / warm slate glow.
  - Frosted glass cards using `backdrop-filter: blur`, hairline `1px` translucent borders, and soft accent glows.
- **Top Bar (`TitleBar`):**
  - App title / icon mark.
  - **Always-on-Top** pin toggle (uses Tauri window API `setAlwaysOnTop`).
  - **Settings** button opening the settings modal.
  - Minimize, Maximize/Restore, and Close controls.

### Main Dashboard (2-Column Glass Grid)
Adapts cleanly to narrower widths down to `720 × 520` px by tightening spacing or stacking vertically if needed.

1. **Left / Primary Card (`TimerCard`)**
   - Mode switcher pills: **Focus** | **Short Break** | **Long Break**.
   - Large circular SVG progress ring colored with the active mode accent.
   - Crisp tabular-nums countdown readout (e.g., `25:00`) and cycle indicator (e.g., `Cycle 1 of 4`).
   - Primary controls: **Start / Pause**, **Reset**, and **Skip to Next Phase**.
   - Keyboard shortcut: `Space` toggles Start/Pause when focus is not inside a text/number input or modal.
   - Subtle visual completion pulse/banner when a phase finishes (also serves as the fallback if OS notifications are unavailable).

2. **Right Card (`SoundMixerCard`)**
   - Header controls: **Master Volume** slider, global **Play / Pause / Mute** toggle, and **"Auto-pause sounds on break"** toggle.
   - **6 Mixable Nature Channels**, each with a dedicated icon, on/off toggle button, smooth individual volume slider (`0–100%`), and subtle active state glow (or inline error indicator if loading fails):
     1. **Rain** — steady real rainfall
     2. **Forest Wind** — woodland breeze and ambiance
     3. **Ocean Waves** — slow shoreline surf
     4. **Campfire** — crackling wood fire
     5. **Thunderstorm** — distant rolling thunder
     6. **Flowing River** — running stream/river water
   - **Quick Preset Buttons** at the bottom to load curated blends in one click:
     - *Rainy Cabin* (Rain + Campfire + faint Thunderstorm)
     - *Ocean Breeze* (Ocean Waves + Forest Wind)
     - *Deep Focus* (Flowing River + Rain)
     - *Clear All* (turns off all active channels)

### Settings Modal (`SettingsModal`)
- Accessible from the top bar; closes via Close button, backdrop click, or `Escape`.
- **Duration Inputs (minutes / count, clamped on blur/save):**
  - Focus duration: `1–180` min (default `25`)
  - Short Break duration: `1–60` min (default `5`)
  - Long Break duration: `1–60` min (default `15`)
  - Sessions before Long Break: `1–12` cycles (default `4`)
- **Behavior Toggles:**
  - Auto-start next session (default `false`)
  - Session-end chime sound (default `true`)
  - Desktop notification (default `true`)
- Saving updated durations applies immediately to the current phase if that phase is idle/reset (or takes effect on the next reset/phase change if currently running).

---

## 3. Architecture & Modules

### Directory Layout
```text
pomodoro-desktop/
├── docs/superpowers/specs/
│   └── 2026-12-22-pomodoro-desktop-design.md
├── public/sounds/
│   ├── rain.mp3 (or .ogg)
│   ├── forest-wind.mp3
│   ├── ocean-waves.mp3
│   ├── campfire.mp3
│   ├── thunderstorm.mp3
│   ├── flowing-river.mp3
│   └── chime.mp3
├── SOUND_CREDITS.md
├── src/
│   ├── core/
│   │   ├── timer.ts          # Pure TS Pomodoro state machine
│   │   └── presets.ts        # Sound mixer channel metadata & presets
│   ├── audio/
│   │   └── soundEngine.ts    # Web Audio API gapless sample engine
│   ├── storage/
│   │   └── persistence.ts    # Validated localStorage load/save helpers
│   ├── hooks/
│   │   ├── usePomodoro.ts    # React wrapper around timer state machine
│   │   └── useSoundMixer.ts  # React wrapper around SoundEngine
│   ├── components/
│   │   ├── TitleBar.tsx
│   │   ├── TimerCard.tsx
│   │   ├── SoundMixerCard.tsx
│   │   └── SettingsModal.tsx
│   ├── App.tsx
│   ├── main.tsx
│   └── styles/               # Dark glassmorphic theme & layout styles
└── src-tauri/                # Tauri v2 Rust backend & config
    ├── Cargo.toml
    ├── tauri.conf.json
    └── src/main.rs / lib.rs
```

### Module Contracts

#### 1. Tauri v2 Backend (`src-tauri/`)
- Configures window size (`920×620`, min `720×520`), frameless window (`decorations: false`), transparent/dark background color to prevent white flash on launch, and capability permissions for window controls (`minimize`, `toggle_maximize`, `close`, `set_always_on_top`, `start_dragging`) and notifications (`tauri-plugin-notification`).
- Exposes no custom heavyweight IPC commands; all desktop integration uses standard Tauri v2 plugins and APIs.

#### 2. Timer State Machine (`src/core/timer.ts`)
- Pure TypeScript with zero React or DOM dependencies.
- Types:
  - `TimerMode = 'focus' | 'shortBreak' | 'longBreak'`
  - `TimerSettings = { focusMinutes, shortBreakMinutes, longBreakMinutes, cyclesBeforeLongBreak, autoStartNext, chimeEnabled, notificationsEnabled }`
  - `TimerState = { mode, status ('idle' | 'running' | 'paused'), remainingMs, durationMs, targetEndMs (number | null), completedFocusCycles, currentCycle }`
- **Drift-free timing:** When started, sets `targetEndMs = now + remainingMs`. On each tick (e.g., every 250 ms), computes `remainingMs = Math.max(0, targetEndMs - now)` instead of decrementing a counter. Minimizing, background throttling, or brief system sleep never causes clock drift.
- **Phase transitions:**
  - Completing `focus` increments `completedFocusCycles`. If `completedFocusCycles % cyclesBeforeLongBreak === 0`, transitions to `longBreak`; otherwise transitions to `shortBreak`.
  - Completing `shortBreak` or `longBreak` transitions back to `focus` (and resets cycle display after `longBreak` completes).
  - If `autoStartNext` is enabled, the next phase enters `running` with a fresh `targetEndMs`; otherwise it enters `idle`.
- Exports `clampSettings(input)` to enforce valid numeric bounds.

#### 3. Real-Recording Audio Engine (`src/audio/soundEngine.ts`)
- Uses the **Web Audio API** (`AudioContext`, `decodeAudioData`, `AudioBufferSourceNode` with `loop = true`) instead of HTML `<audio>` elements so loop boundaries stay seamless and gapless.
- Manages a single shared `AudioContext`, one `masterGain: GainNode`, and per-channel `{ buffer, source, gain, loading, error }` records.
- **Lazy loading:** Audio files are fetched and decoded on first toggle of a channel (or on first play if pre-selected), keeping startup instant and memory footprint low.
- **Click-free gain ramps:** Volume adjustments, channel toggles, mute, and pause/resume ramp gain smoothly using `linearRampToValueAtTime` (~80–120 ms).
- **Session chime:** Decodes `chime.mp3` (real soft bell or singing bowl recording) on demand or when a focus/break timer approaches completion and plays it once per phase transition when `chimeEnabled` is true.
- **Channel failure isolation:** If any individual sound file fails to fetch or decode, `SoundEngine` marks only that channel with an error message and reports it via callback/state without disrupting playback of other channels or the timer.

#### 4. Bundled Nature Sound Assets (`public/sounds/`)
- Authentic, royalty-free / CC0 real-world field recordings bundled locally inside `public/sounds/` in compressed web-friendly format (`.mp3` or `.ogg`, targeting smooth looping and modest total bundle size).
- Sources drawn from open CC0 / royalty-free ambient repositories or archives (such as Wikimedia Commons CC0/CC-BY recordings or open-source ambient sound collections whose asset licenses permit redistribution, such as verified CC0/Pixabay-licensed recordings used by `remvze/moodist`).
- Every bundled file's source URL, author, and license is recorded in `SOUND_CREDITS.md` at the repository root.

#### 5. Persistence (`src/storage/persistence.ts`)
- Stores a versioned JSON payload in `localStorage` under a dedicated key (e.g., `pomodoro_desktop_state_v1`).
- Persists:
  - `settings` (`TimerSettings`)
  - `mixer` (`masterVolume`, `autoPauseOnBreak`, per-channel `volume`, and saved `selected` channels)
- **Safe startup behavior:** On app launch, the mixer restores saved volumes and selected channels for convenience, but starts **paused/inactive** until the user presses Play or toggles a sound channel so audio never blasts unexpectedly on launch.
- Validates all loaded fields (type checks, finite number checks, clamping) and silently falls back to defaults on missing, malformed, or version-mismatched data.
- Debounces writes (~250 ms) during slider drags to avoid excessive synchronous storage writes.

### Data Flow
1. User interacts with `TimerCard`, `SoundMixerCard`, or `SettingsModal`.
2. Hooks (`usePomodoro`, `useSoundMixer`) update state, drive `timer.ts` transitions or `SoundEngine` real-time gain ramps, and schedule debounced saves via `persistence.ts`.
3. When `usePomodoro` detects a phase completion (`remainingMs === 0`), it invokes a single `onPhaseComplete(completedMode, nextMode)` handler that:
   - Plays the session chime (if `chimeEnabled`).
   - Sends a native Windows notification via `tauri-plugin-notification` (if `notificationsEnabled`), falling back silently to the in-app visual pulse/banner if permission is denied or unavailable.
   - Pauses ambient sound playback when entering `shortBreak` or `longBreak` if `autoPauseOnBreak` is enabled (and optionally resumes if user returns to Focus, or leaves it ready to toggle cleanly — specifically: pauses on break transition; user can resume manually or on next Focus start).

---

## 4. Error Handling & Edge Cases

| Scenario | Behavior |
|---|---|
| Browser/WebView2 autoplay restriction | `AudioContext.resume()` is invoked on the first user gesture before starting any source node. |
| Single sound asset fails to fetch/decode | Channel displays a subtle inline error state and disables cleanly; timer and all other channels continue working. |
| Invalid or out-of-range duration inputs | Clamped by `clampSettings` (Focus `1–180`, Breaks `1–60`, Cycles `1–12`); non-numeric inputs revert to previous valid value. |
| Corrupted or missing `localStorage` data | Validation catches parse/type errors and restores safe defaults without crashing. |
| OS notification permission blocked/unavailable | Caught safely; chime and in-app visual completion pulse still fire. |
| Window minimized or system sleeps during run | Next `Date.now()` tick computes exact remaining time and triggers completion immediately if elapsed time passed `targetEndMs`. |
| Changing durations while timer is running | Running countdown is not interrupted; updated duration applies cleanly to subsequent resets or next phase of that mode. |

---

## 5. Testing & Verification

### Unit Tests (Vitest)
- **`src/core/timer.ts`:**
  - Mode cycling: Focus → Short Break → Focus → ... → Long Break after `cyclesBeforeLongBreak` focus sessions → Focus.
  - Drift-free elapsed calculation using mocked timestamps (`now` jumps forward accurately on resume/sleep).
  - Pause/resume preserves remaining time precisely.
  - Reset restores current mode's configured duration and stops ticking.
  - `clampSettings` enforces lower/upper bounds and rejects `NaN` / non-finite values.
- **`src/storage/persistence.ts`:**
  - Round-trip serialization/deserialization of settings and mixer state.
  - Safe fallback when JSON is malformed, empty, or contains invalid field types.
  - Mixer always restores with active playback paused on initial launch.
- **`src/audio/soundEngine.ts` (with mocked `AudioContext` / `fetch`):**
  - Lazy fetch/decode called once per channel and cached on subsequent toggles.
  - Failed fetch/decode isolates error to the failing channel without throwing.
  - Mute and `autoPauseOnBreak` ramp gain down cleanly and restore previous levels.
  - Preset loading activates the exact specified channels and volumes; *Clear All* turns off all channels.

### Integration & Desktop Build Verification
- `npm test`: All Vitest unit tests pass.
- `npm run build`: TypeScript type-check (`tsc`) and Vite production bundle succeed cleanly.
- `cargo check` / `npm run tauri build` (and/or interactive `tauri dev` check): Confirms the native Windows Tauri v2 app compiles, launches without errors, displays the dark glassmorphic window with working controls, plays real bundled nature recordings seamlessly, and triggers notifications cleanly.
