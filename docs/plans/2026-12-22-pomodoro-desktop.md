# Pomodoro Desktop App Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build Lumina Focus, a lightweight offline-first Windows desktop Pomodoro timer with a sleek glassmorphic dark-mode dashboard and a 6-channel real-recording nature sound mixer.

**Architecture:** Tauri v2 provides the frameless native Windows shell (`920×620`, min `720×520`, always-on-top, window controls, native toast notifications). React + TypeScript + Vite power the glassmorphic UI, decoupled from a pure wall-clock timer state machine (`src/core/timer.ts`), a gapless Web Audio API sample engine (`src/audio/soundEngine.ts`) playing bundled real-world `.mp3` field recordings, and a validated `localStorage` persistence layer (`src/storage/persistence.ts`).

**Tech Stack:** Tauri v2 (`tauri`, `tauri-plugin-notification`), Rust (1.96, `x86_64-pc-windows-msvc`), React 19, TypeScript 5, Vite 6, Vitest 3, `lucide-react`, Web Audio API.

---

### Task 1: Project Scaffolding (Tauri v2 + React + TypeScript + Vite + Vitest)

**Files:**
- Create: `.gitignore`
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `vitest.config.ts`
- Create: `index.html`
- Create: `src/vite-env.d.ts`
- Create: `src-tauri/Cargo.toml`
- Create: `src-tauri/build.rs`
- Create: `src-tauri/tauri.conf.json`
- Create: `src-tauri/capabilities/default.json`
- Create: `src-tauri/src/lib.rs`
- Create: `src-tauri/src/main.rs`
- Create: `src-tauri/icons/icon.png` (generated source icon, then `tauri icon` generates `.ico` / multi-size icons)

**Step 1: Create root config files**

`.gitignore`:
```gitignore
node_modules/
dist/
src-tauri/target/
src-tauri/gen/
*.local
.DS_Store
Thumbs.db
```

`package.json`:
```json
{
  "name": "pomodoro-desktop",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest",
    "tauri": "tauri"
  },
  "dependencies": {
    "@tauri-apps/api": "^2.4.0",
    "@tauri-apps/plugin-notification": "^2.2.0",
    "lucide-react": "^0.475.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@tauri-apps/cli": "^2.4.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^4.3.4",
    "jsdom": "^26.0.0",
    "typescript": "^5.7.3",
    "vite": "^6.1.0",
    "vitest": "^3.0.5"
  }
}
```

`tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
```

`vite.config.ts`:
```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    watch: {
      ignored: ['**/src-tauri/**'],
    },
  },
  envPrefix: ['VITE_', 'TAURI_ENV_'],
  build: {
    target: process.env.TAURI_ENV_PLATFORM === 'windows' ? 'chrome105' : 'safari13',
    minify: !process.env.TAURI_ENV_DEBUG ? 'esbuild' : false,
    sourcemap: !!process.env.TAURI_ENV_DEBUG,
  },
});
```

`vitest.config.ts`:
```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
```

`index.html`:
```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Lumina Focus</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

`src/vite-env.d.ts`:
```ts
/// <reference types="vite/client" />
```

**Step 2: Create Tauri v2 backend files**

`src-tauri/Cargo.toml`:
```toml
[package]
name = "pomodoro-desktop"
version = "0.1.0"
description = "Lumina Focus - Pomodoro desktop timer with multi-nature ambient sound mixer"
authors = ["REBIH Mohamed Abdelbari"]
edition = "2021"

[lib]
name = "pomodoro_desktop_lib"
crate-type = ["staticlib", "cdylib", "rlib"]

[build-dependencies]
tauri-build = { version = "2", features = [] }

[dependencies]
tauri = { version = "2", features = [] }
tauri-plugin-notification = "2"
serde = { version = "1", features = ["derive"] }
serde_json = "1"
```

`src-tauri/build.rs`:
```rust
fn main() {
    tauri_build::build()
}
```

`src-tauri/tauri.conf.json`:
```json
{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "Lumina Focus",
  "version": "0.1.0",
  "identifier": "com.luminafocus.pomodoro",
  "build": {
    "beforeDevCommand": "npm run dev",
    "devUrl": "http://localhost:1420",
    "beforeBuildCommand": "npm run build",
    "frontendDist": "../dist"
  },
  "app": {
    "windows": [
      {
        "title": "Lumina Focus",
        "width": 920,
        "height": 620,
        "minWidth": 720,
        "minHeight": 520,
        "resizable": true,
        "decorations": false,
        "center": true,
        "backgroundColor": "#090b12"
      }
    ],
    "security": {
      "csp": "default-src 'self'; img-src 'self' data:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self' ipc: http://ipc.localhost"
    }
  },
  "bundle": {
    "active": true,
    "targets": "all",
    "icon": [
      "icons/32x32.png",
      "icons/128x128.png",
      "icons/128x128@2x.png",
      "icons/icon.ico"
    ]
  }
}
```

`src-tauri/capabilities/default.json`:
```json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "default",
  "description": "Default desktop permissions for Lumina Focus",
  "windows": ["main"],
  "permissions": [
    "core:default",
    "core:window:allow-minimize",
    "core:window:allow-toggle-maximize",
    "core:window:allow-maximize",
    "core:window:allow-unmaximize",
    "core:window:allow-is-maximized",
    "core:window:allow-close",
    "core:window:allow-start-dragging",
    "core:window:allow-set-always-on-top",
    "notification:default"
  ]
}
```

`src-tauri/src/lib.rs`:
```rust
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

`src-tauri/src/main.rs`:
```rust
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    pomodoro_desktop_lib::run()
}
```

**Step 3: Install dependencies and generate Tauri app icons**

Run in PowerShell from `C:\Users\asus\Desktop\Projects\pomodoro-desktop`:
```powershell
npm install
```
Expected: exit code 0, `node_modules/` created and `package-lock.json` written.

Create a clean 1024×1024 PNG icon (dark obsidian rounded background with soft indigo ring) using PowerShell `System.Drawing` at `src-tauri/icons/source-icon.png`, then run:
```powershell
npx tauri icon src-tauri/icons/source-icon.png -o src-tauri/icons
```
Expected: `32x32.png`, `128x128.png`, `128x128@2x.png`, and `icon.ico` generated inside `src-tauri/icons/`.

**Step 4: Verify Rust backend compiles**

Run:
```powershell
cargo check --manifest-path src-tauri/Cargo.toml
```
Expected: `Finished 'dev' profile` with exit code 0.

**Step 5: Commit**

```powershell
git add .gitignore package.json package-lock.json tsconfig.json vite.config.ts vitest.config.ts index.html src/vite-env.d.ts src-tauri/
git commit -m "chore: scaffold Tauri v2 React TypeScript project"
```

---

### Task 2: Bundle Real Nature Field Recordings & Attribution

**Files:**
- Create: `public/sounds/rain.mp3`
- Create: `public/sounds/forest-wind.mp3`
- Create: `public/sounds/ocean-waves.mp3`
- Create: `public/sounds/campfire.mp3`
- Create: `public/sounds/thunderstorm.mp3`
- Create: `public/sounds/flowing-river.mp3`
- Create: `public/sounds/chime.mp3`
- Create: `SOUND_CREDITS.md`

**Step 1: Download verified real-world field recordings from `remvze/moodist`**

Run in PowerShell from `C:\Users\asus\Desktop\Projects\pomodoro-desktop`:
```powershell
New-Item -ItemType Directory -Path 'public\sounds' -Force | Out-Null
$base = 'https://raw.githubusercontent.com/remvze/moodist/main/public/sounds'
$files = @{
  'rain.mp3'          = 'rain/light-rain.mp3'
  'forest-wind.mp3'   = 'nature/wind-in-trees.mp3'
  'ocean-waves.mp3'   = 'nature/waves.mp3'
  'campfire.mp3'      = 'nature/campfire.mp3'
  'thunderstorm.mp3'  = 'rain/thunder.mp3'
  'flowing-river.mp3' = 'nature/river.mp3'
  'chime.mp3'         = 'alarm.mp3'
}
foreach ($entry in $files.GetEnumerator()) {
  $out = Join-Path 'public\sounds' $entry.Key
  Invoke-WebRequest -Uri "$base/$($entry.Value)" -OutFile $out -UseBasicParsing
}
Get-ChildItem 'public\sounds' | Select-Object Name, Length
```
Expected: All 7 `.mp3` files present, each > 50,000 bytes (approx. 133 KB – 3.9 MB each, ~15 MB total).

**Step 2: Write `SOUND_CREDITS.md`**

```markdown
# Sound Credits & Licensing

All ambient nature field recordings and the session-end chime bundled in `public/sounds/` are sourced from the open-source [Moodist](https://github.com/remvze/moodist) ambient sound project (repository licensed under MIT; third-party audio assets licensed under the [Pixabay Content License](https://pixabay.com/service/license-summary/) or [Creative Commons Zero (CC0)](https://creativecommons.org/publicdomain/zero/1.0/)).

| Local Asset | Channel | Upstream Path (`remvze/moodist`) |
| --- | --- | --- |
| `public/sounds/rain.mp3` | Rain | `public/sounds/rain/light-rain.mp3` |
| `public/sounds/forest-wind.mp3` | Forest Wind | `public/sounds/nature/wind-in-trees.mp3` |
| `public/sounds/ocean-waves.mp3` | Ocean Waves | `public/sounds/nature/waves.mp3` |
| `public/sounds/campfire.mp3` | Campfire | `public/sounds/nature/campfire.mp3` |
| `public/sounds/thunderstorm.mp3` | Thunderstorm | `public/sounds/rain/thunder.mp3` |
| `public/sounds/flowing-river.mp3` | Flowing River | `public/sounds/nature/river.mp3` |
| `public/sounds/chime.mp3` | Session Chime | `public/sounds/alarm.mp3` |
```

**Step 3: Verify downloaded files**

Check that none are HTML error pages and all exceed 50 KB:
```powershell
Get-ChildItem 'public\sounds\*.mp3' | ForEach-Object { if ($_.Length -lt 50000) { throw "Too small: $($_.Name)" } }; 'All 7 sound files verified.'
```
Expected: `All 7 sound files verified.`

**Step 4: Commit**

```powershell
git add public/sounds/ SOUND_CREDITS.md
git commit -m "assets: bundle real nature field recordings and credits"
```

---

### Task 3: Pure Pomodoro Timer State Machine (TDD)

**Files:**
- Create: `src/core/timer.test.ts`
- Create: `src/core/timer.ts`

**Step 1: Write the failing tests in `src/core/timer.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  applySettings,
  clampSettings,
  createInitialState,
  formatTime,
  pauseTimer,
  resetTimer,
  skipPhase,
  startTimer,
  switchMode,
  tickTimer,
} from './timer';

describe('clampSettings', () => {
  it('clamps out-of-range numeric values and preserves valid booleans', () => {
    const clamped = clampSettings({
      focusMinutes: 999,
      shortBreakMinutes: 0,
      longBreakMinutes: -5,
      cyclesBeforeLongBreak: 50,
      autoStartNext: true,
      chimeEnabled: false,
      notificationsEnabled: true,
    });

    expect(clamped).toEqual({
      focusMinutes: 180,
      shortBreakMinutes: 1,
      longBreakMinutes: 1,
      cyclesBeforeLongBreak: 12,
      autoStartNext: true,
      chimeEnabled: false,
      notificationsEnabled: true,
    });
  });

  it('falls back to defaults for NaN or non-finite values', () => {
    const clamped = clampSettings({
      focusMinutes: Number.NaN,
      shortBreakMinutes: Number.POSITIVE_INFINITY,
      longBreakMinutes: 15,
      cyclesBeforeLongBreak: 4,
    });

    expect(clamped.focusMinutes).toBe(DEFAULT_SETTINGS.focusMinutes);
    expect(clamped.shortBreakMinutes).toBe(DEFAULT_SETTINGS.shortBreakMinutes);
  });
});

describe('timer lifecycle and drift-free timing', () => {
  it('starts, ticks accurately using wall-clock timestamps, pauses, and resumes', () => {
    const initial = createInitialState(DEFAULT_SETTINGS);
    expect(initial.mode).toBe('focus');
    expect(initial.status).toBe('idle');
    expect(initial.remainingMs).toBe(25 * 60_000);

    const started = startTimer(initial, 1_000);
    expect(started.status).toBe('running');
    expect(started.targetEndMs).toBe(1_000 + 25 * 60_000);

    // Jump 10 seconds forward (simulating background throttling or sleep)
    const after10s = tickTimer(started, DEFAULT_SETTINGS, 11_000);
    expect(after10s.completed).toBeNull();
    expect(after10s.state.remainingMs).toBe(25 * 60_000 - 10_000);

    const paused = pauseTimer(after10s.state, 16_000);
    expect(paused.status).toBe('paused');
    expect(paused.targetEndMs).toBeNull();
    expect(paused.remainingMs).toBe(25 * 60_000 - 15_000);

    const resumed = startTimer(paused, 100_000);
    expect(resumed.targetEndMs).toBe(100_000 + (25 * 60_000 - 15_000));
  });

  it('cycles Focus -> Short Break -> ... -> Long Break -> Focus', () => {
    const settings = { ...DEFAULT_SETTINGS, cyclesBeforeLongBreak: 2, autoStartNext: false };
    let state = startTimer(createInitialState(settings), 0);

    // Complete focus cycle 1 -> shortBreak
    let tick = tickTimer(state, settings, state.targetEndMs!);
    expect(tick.completed).toEqual({ completedMode: 'focus', nextMode: 'shortBreak' });
    expect(tick.state.mode).toBe('shortBreak');
    expect(tick.state.status).toBe('idle');
    expect(tick.state.currentCycle).toBe(1);

    // Complete shortBreak -> focus cycle 2
    state = startTimer(tick.state, 10_000);
    tick = tickTimer(state, settings, state.targetEndMs!);
    expect(tick.completed).toEqual({ completedMode: 'shortBreak', nextMode: 'focus' });
    expect(tick.state.mode).toBe('focus');
    expect(tick.state.currentCycle).toBe(2);

    // Complete focus cycle 2 -> longBreak
    state = startTimer(tick.state, 20_000);
    tick = tickTimer(state, settings, state.targetEndMs!);
    expect(tick.completed).toEqual({ completedMode: 'focus', nextMode: 'longBreak' });
    expect(tick.state.mode).toBe('longBreak');

    // Complete longBreak -> focus cycle 1
    state = startTimer(tick.state, 30_000);
    tick = tickTimer(state, settings, state.targetEndMs!);
    expect(tick.completed).toEqual({ completedMode: 'longBreak', nextMode: 'focus' });
    expect(tick.state.mode).toBe('focus');
    expect(tick.state.currentCycle).toBe(1);
    expect(tick.state.completedFocusCycles).toBe(0);
  });

  it('auto-starts the next phase when autoStartNext is enabled', () => {
    const settings = { ...DEFAULT_SETTINGS, autoStartNext: true };
    const running = startTimer(createInitialState(settings), 0);
    const tick = tickTimer(running, settings, running.targetEndMs! + 500);

    expect(tick.state.mode).toBe('shortBreak');
    expect(tick.state.status).toBe('running');
    expect(tick.state.targetEndMs).toBe(running.targetEndMs! + 500 + settings.shortBreakMinutes * 60_000);
  });

  it('resets, switches modes, skips phases, and applies settings safely', () => {
    const settings = { ...DEFAULT_SETTINGS, focusMinutes: 30 };
    const initial = createInitialState(DEFAULT_SETTINGS);
    const updatedIdle = applySettings(initial, settings);
    expect(updatedIdle.remainingMs).toBe(30 * 60_000);

    const running = startTimer(initial, 0);
    const updatedRunning = applySettings(running, settings);
    expect(updatedRunning.remainingMs).toBe(25 * 60_000);
    expect(updatedRunning.status).toBe('running');

    const reset = resetTimer(updatedRunning, settings);
    expect(reset.status).toBe('idle');
    expect(reset.remainingMs).toBe(30 * 60_000);

    const switched = switchMode(reset, 'longBreak', settings);
    expect(switched.mode).toBe('longBreak');
    expect(switched.remainingMs).toBe(settings.longBreakMinutes * 60_000);

    const skipped = skipPhase(createInitialState(settings), settings, 500);
    expect(skipped.completed).toEqual({ completedMode: 'focus', nextMode: 'shortBreak' });
    expect(skipped.state.mode).toBe('shortBreak');
  });
});

describe('formatTime', () => {
  it('formats milliseconds into MM:SS rounding up partial seconds', () => {
    expect(formatTime(25 * 60_000)).toBe('25:00');
    expect(formatTime(1_001)).toBe('00:02');
    expect(formatTime(0)).toBe('00:00');
    expect(formatTime(-100)).toBe('00:00');
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npx vitest run src/core/timer.test.ts`
Expected: FAIL with module `./timer` not found.

**Step 3: Implement `src/core/timer.ts`**

```ts
export type TimerMode = 'focus' | 'shortBreak' | 'longBreak';
export type TimerStatus = 'idle' | 'running' | 'paused';

export interface TimerSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  cyclesBeforeLongBreak: number;
  autoStartNext: boolean;
  chimeEnabled: boolean;
  notificationsEnabled: boolean;
}

export interface TimerState {
  mode: TimerMode;
  status: TimerStatus;
  remainingMs: number;
  durationMs: number;
  targetEndMs: number | null;
  completedFocusCycles: number;
  currentCycle: number;
}

export interface PhaseTransition {
  completedMode: TimerMode;
  nextMode: TimerMode;
}

export interface TickResult {
  state: TimerState;
  completed: PhaseTransition | null;
}

export const DEFAULT_SETTINGS: TimerSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  cyclesBeforeLongBreak: 4,
  autoStartNext: false,
  chimeEnabled: true,
  notificationsEnabled: true,
};

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function clampSettings(input: Partial<TimerSettings>): TimerSettings {
  return {
    focusMinutes: clampInt(input.focusMinutes, 1, 180, DEFAULT_SETTINGS.focusMinutes),
    shortBreakMinutes: clampInt(input.shortBreakMinutes, 1, 60, DEFAULT_SETTINGS.shortBreakMinutes),
    longBreakMinutes: clampInt(input.longBreakMinutes, 1, 60, DEFAULT_SETTINGS.longBreakMinutes),
    cyclesBeforeLongBreak: clampInt(
      input.cyclesBeforeLongBreak,
      1,
      12,
      DEFAULT_SETTINGS.cyclesBeforeLongBreak,
    ),
    autoStartNext:
      typeof input.autoStartNext === 'boolean' ? input.autoStartNext : DEFAULT_SETTINGS.autoStartNext,
    chimeEnabled:
      typeof input.chimeEnabled === 'boolean' ? input.chimeEnabled : DEFAULT_SETTINGS.chimeEnabled,
    notificationsEnabled:
      typeof input.notificationsEnabled === 'boolean'
        ? input.notificationsEnabled
        : DEFAULT_SETTINGS.notificationsEnabled,
  };
}

export function getModeDurationMs(mode: TimerMode, settings: TimerSettings): number {
  switch (mode) {
    case 'focus':
      return settings.focusMinutes * 60_000;
    case 'shortBreak':
      return settings.shortBreakMinutes * 60_000;
    case 'longBreak':
      return settings.longBreakMinutes * 60_000;
  }
}

export function createInitialState(settings: TimerSettings, mode: TimerMode = 'focus'): TimerState {
  const durationMs = getModeDurationMs(mode, settings);
  return {
    mode,
    status: 'idle',
    remainingMs: durationMs,
    durationMs,
    targetEndMs: null,
    completedFocusCycles: 0,
    currentCycle: 1,
  };
}

export function startTimer(state: TimerState, nowMs: number): TimerState {
  if (state.status === 'running') {
    return state;
  }
  const remainingMs = state.remainingMs > 0 ? state.remainingMs : state.durationMs;
  return {
    ...state,
    status: 'running',
    remainingMs,
    targetEndMs: nowMs + remainingMs,
  };
}

export function pauseTimer(state: TimerState, nowMs: number): TimerState {
  if (state.status !== 'running' || state.targetEndMs === null) {
    return state;
  }
  return {
    ...state,
    status: 'paused',
    remainingMs: Math.max(0, state.targetEndMs - nowMs),
    targetEndMs: null,
  };
}

export function resetTimer(state: TimerState, settings: TimerSettings): TimerState {
  const durationMs = getModeDurationMs(state.mode, settings);
  return {
    ...state,
    status: 'idle',
    remainingMs: durationMs,
    durationMs,
    targetEndMs: null,
  };
}

export function switchMode(state: TimerState, mode: TimerMode, settings: TimerSettings): TimerState {
  const durationMs = getModeDurationMs(mode, settings);
  return {
    ...state,
    mode,
    status: 'idle',
    remainingMs: durationMs,
    durationMs,
    targetEndMs: null,
  };
}

function advancePhase(state: TimerState, settings: TimerSettings, nowMs: number): TickResult {
  const completedMode = state.mode;
  let nextMode: TimerMode;
  let completedFocusCycles = state.completedFocusCycles;
  let currentCycle = state.currentCycle;

  if (completedMode === 'focus') {
    completedFocusCycles += 1;
    if (completedFocusCycles % settings.cyclesBeforeLongBreak === 0) {
      nextMode = 'longBreak';
    } else {
      nextMode = 'shortBreak';
    }
  } else if (completedMode === 'longBreak') {
    nextMode = 'focus';
    completedFocusCycles = 0;
    currentCycle = 1;
  } else {
    nextMode = 'focus';
    currentCycle = Math.min(settings.cyclesBeforeLongBreak, completedFocusCycles + 1);
  }

  const nextDurationMs = getModeDurationMs(nextMode, settings);
  const autoStart = settings.autoStartNext;

  return {
    state: {
      mode: nextMode,
      status: autoStart ? 'running' : 'idle',
      remainingMs: nextDurationMs,
      durationMs: nextDurationMs,
      targetEndMs: autoStart ? nowMs + nextDurationMs : null,
      completedFocusCycles,
      currentCycle,
    },
    completed: { completedMode, nextMode },
  };
}

export function tickTimer(state: TimerState, settings: TimerSettings, nowMs: number): TickResult {
  if (state.status !== 'running' || state.targetEndMs === null) {
    return { state, completed: null };
  }

  const remainingMs = Math.max(0, state.targetEndMs - nowMs);
  if (remainingMs === 0) {
    return advancePhase(state, settings, nowMs);
  }

  return {
    state: {
      ...state,
      remainingMs,
    },
    completed: null,
  };
}

export function skipPhase(state: TimerState, settings: TimerSettings, nowMs: number): TickResult {
  return advancePhase(state, settings, nowMs);
}

export function applySettings(state: TimerState, settings: TimerSettings): TimerState {
  if (state.status !== 'idle') {
    return state;
  }
  const durationMs = getModeDurationMs(state.mode, settings);
  return {
    ...state,
    durationMs,
    remainingMs: durationMs,
    currentCycle: Math.min(state.currentCycle, settings.cyclesBeforeLongBreak),
  };
}

export function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
```

**Step 4: Run test to verify it passes**

Run: `npx vitest run src/core/timer.test.ts`
Expected: PASS (all tests green).

**Step 5: Commit**

```powershell
git add src/core/timer.ts src/core/timer.test.ts
git commit -m "feat: add drift-free Pomodoro timer state machine"
```

---

### Task 4: Nature Sound Presets & Validated Persistence Layer (TDD)

**Files:**
- Create: `src/core/presets.ts`
- Create: `src/storage/persistence.test.ts`
- Create: `src/storage/persistence.ts`

**Step 1: Create `src/core/presets.ts`**

```ts
export type SoundChannelId =
  | 'rain'
  | 'forest-wind'
  | 'ocean-waves'
  | 'campfire'
  | 'thunderstorm'
  | 'flowing-river';

export interface SoundChannelDef {
  id: SoundChannelId;
  label: string;
  description: string;
  src: string;
  defaultVolume: number;
}

export interface SoundPreset {
  id: string;
  label: string;
  levels: Partial<Record<SoundChannelId, number>>;
}

export const CHIME_SRC = '/sounds/chime.mp3';

export const SOUND_CHANNELS: SoundChannelDef[] = [
  {
    id: 'rain',
    label: 'Rain',
    description: 'Steady soft rainfall',
    src: '/sounds/rain.mp3',
    defaultVolume: 0.65,
  },
  {
    id: 'forest-wind',
    label: 'Forest Wind',
    description: 'Woodland breeze in trees',
    src: '/sounds/forest-wind.mp3',
    defaultVolume: 0.5,
  },
  {
    id: 'ocean-waves',
    label: 'Ocean Waves',
    description: 'Slow shoreline surf',
    src: '/sounds/ocean-waves.mp3',
    defaultVolume: 0.6,
  },
  {
    id: 'campfire',
    label: 'Campfire',
    description: 'Warm crackling wood fire',
    src: '/sounds/campfire.mp3',
    defaultVolume: 0.55,
  },
  {
    id: 'thunderstorm',
    label: 'Thunderstorm',
    description: 'Distant rolling thunder',
    src: '/sounds/thunderstorm.mp3',
    defaultVolume: 0.35,
  },
  {
    id: 'flowing-river',
    label: 'Flowing River',
    description: 'Gentle running stream',
    src: '/sounds/flowing-river.mp3',
    defaultVolume: 0.55,
  },
];

export const SOUND_PRESETS: SoundPreset[] = [
  {
    id: 'rainy-cabin',
    label: 'Rainy Cabin',
    levels: {
      rain: 0.65,
      campfire: 0.5,
      thunderstorm: 0.25,
    },
  },
  {
    id: 'ocean-breeze',
    label: 'Ocean Breeze',
    levels: {
      'ocean-waves': 0.7,
      'forest-wind': 0.35,
    },
  },
  {
    id: 'deep-focus',
    label: 'Deep Focus',
    levels: {
      'flowing-river': 0.55,
      rain: 0.45,
    },
  },
  {
    id: 'clear-all',
    label: 'Clear All',
    levels: {},
  },
];
```

**Step 2: Write failing tests in `src/storage/persistence.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../core/timer';
import {
  STORAGE_KEY,
  createDefaultPersistedState,
  loadPersistedState,
  savePersistedState,
  type StorageLike,
} from './persistence';

function createMemoryStorage(initial?: Record<string, string>): StorageLike {
  const map = new Map<string, string>(Object.entries(initial ?? {}));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

describe('persistence', () => {
  it('returns defaults when storage is empty or corrupted', () => {
    expect(loadPersistedState(createMemoryStorage())).toEqual(createDefaultPersistedState());
    expect(
      loadPersistedState(createMemoryStorage({ [STORAGE_KEY]: '{not-valid-json' })),
    ).toEqual(createDefaultPersistedState());
    expect(
      loadPersistedState(createMemoryStorage({ [STORAGE_KEY]: JSON.stringify({ version: 999 }) })),
    ).toEqual(createDefaultPersistedState());
  });

  it('round-trips valid state and clamps out-of-range fields', () => {
    const storage = createMemoryStorage();
    const state = createDefaultPersistedState();
    state.settings = { ...DEFAULT_SETTINGS, focusMinutes: 45, autoStartNext: true };
    state.mixer.masterVolume = 0.8;
    state.mixer.autoPauseOnBreak = false;
    state.mixer.channels.rain = { selected: true, volume: 0.72 };

    savePersistedState(state, storage);
    const loaded = loadPersistedState(storage);

    expect(loaded.settings.focusMinutes).toBe(45);
    expect(loaded.settings.autoStartNext).toBe(true);
    expect(loaded.mixer.masterVolume).toBe(0.8);
    expect(loaded.mixer.autoPauseOnBreak).toBe(false);
    expect(loaded.mixer.channels.rain).toEqual({ selected: true, volume: 0.72 });
  });

  it('clamps invalid mixer volumes and rejects non-boolean flags', () => {
    const storage = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        version: 1,
        settings: { focusMinutes: 999, shortBreakMinutes: 'bad' },
        mixer: {
          masterVolume: 5,
          autoPauseOnBreak: 'yes',
          channels: {
            rain: { selected: true, volume: -1 },
            campfire: { selected: 'nope', volume: 0.4 },
          },
        },
      }),
    });

    const loaded = loadPersistedState(storage);
    expect(loaded.settings.focusMinutes).toBe(180);
    expect(loaded.settings.shortBreakMinutes).toBe(DEFAULT_SETTINGS.shortBreakMinutes);
    expect(loaded.mixer.masterVolume).toBe(1);
    expect(loaded.mixer.autoPauseOnBreak).toBe(true);
    expect(loaded.mixer.channels.rain).toEqual({ selected: true, volume: 0 });
    expect(loaded.mixer.channels.campfire).toEqual({ selected: false, volume: 0.4 });
  });
});
```

**Step 3: Run test to verify it fails**

Run: `npx vitest run src/storage/persistence.test.ts`
Expected: FAIL with module `./persistence` not found.

**Step 4: Implement `src/storage/persistence.ts`**

```ts
import { SOUND_CHANNELS, type SoundChannelId } from '../core/presets';
import { DEFAULT_SETTINGS, clampSettings, type TimerSettings } from '../core/timer';

export const STORAGE_KEY = 'pomodoro_desktop_state_v1';
const SCHEMA_VERSION = 1;

export interface PersistedChannelState {
  selected: boolean;
  volume: number;
}

export interface PersistedMixerState {
  masterVolume: number;
  autoPauseOnBreak: boolean;
  channels: Record<SoundChannelId, PersistedChannelState>;
}

export interface PersistedAppState {
  version: number;
  settings: TimerSettings;
  mixer: PersistedMixerState;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function clampUnit(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(1, Math.max(0, value));
}

export function createDefaultPersistedState(): PersistedAppState {
  const channels = {} as Record<SoundChannelId, PersistedChannelState>;
  for (const ch of SOUND_CHANNELS) {
    channels[ch.id] = { selected: false, volume: ch.defaultVolume };
  }
  return {
    version: SCHEMA_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    mixer: {
      masterVolume: 0.75,
      autoPauseOnBreak: true,
      channels,
    },
  };
}

export function loadPersistedState(storage?: StorageLike): PersistedAppState {
  const defaults = createDefaultPersistedState();
  const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!target) {
    return defaults;
  }

  let parsed: unknown;
  try {
    const raw = target.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    parsed = JSON.parse(raw);
  } catch {
    return defaults;
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return defaults;
  }
  const obj = parsed as Record<string, unknown>;
  if (obj.version !== SCHEMA_VERSION) {
    return defaults;
  }

  const rawSettings =
    typeof obj.settings === 'object' && obj.settings !== null
      ? (obj.settings as Partial<TimerSettings>)
      : {};
  const settings = clampSettings(rawSettings);

  const rawMixer =
    typeof obj.mixer === 'object' && obj.mixer !== null
      ? (obj.mixer as Record<string, unknown>)
      : {};
  const rawChannels =
    typeof rawMixer.channels === 'object' && rawMixer.channels !== null
      ? (rawMixer.channels as Record<string, unknown>)
      : {};

  const channels = { ...defaults.mixer.channels };
  for (const ch of SOUND_CHANNELS) {
    const entry = rawChannels[ch.id];
    if (typeof entry === 'object' && entry !== null) {
      const e = entry as Record<string, unknown>;
      channels[ch.id] = {
        selected: typeof e.selected === 'boolean' ? e.selected : false,
        volume: clampUnit(e.volume, ch.defaultVolume),
      };
    }
  }

  return {
    version: SCHEMA_VERSION,
    settings,
    mixer: {
      masterVolume: clampUnit(rawMixer.masterVolume, defaults.mixer.masterVolume),
      autoPauseOnBreak:
        typeof rawMixer.autoPauseOnBreak === 'boolean'
          ? rawMixer.autoPauseOnBreak
          : defaults.mixer.autoPauseOnBreak,
      channels,
    },
  };
}

export function savePersistedState(state: PersistedAppState, storage?: StorageLike): void {
  const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!target) return;
  try {
    target.setItem(STORAGE_KEY, JSON.stringify({ ...state, version: SCHEMA_VERSION }));
  } catch {
    // Ignore quota or private-mode errors
  }
}
```

**Step 5: Run tests to verify they pass**

Run: `npx vitest run src/storage/persistence.test.ts`
Expected: PASS (all tests green).

**Step 6: Commit**

```powershell
git add src/core/presets.ts src/storage/persistence.ts src/storage/persistence.test.ts
git commit -m "feat: add nature sound presets and validated localStorage persistence"
```

---

### Task 5: Gapless Web Audio Sample Engine (TDD)

**Files:**
- Create: `src/audio/soundEngine.test.ts`
- Create: `src/audio/soundEngine.ts`

**Step 1: Write failing tests in `src/audio/soundEngine.test.ts`**

```ts
import { describe, expect, it, vi } from 'vitest';
import { SoundEngine, type AudioContextLike } from './soundEngine';

function createMockAudioContext() {
  const createdSources: Array<{
    loop: boolean;
    started: boolean;
    stopped: boolean;
    buffer: unknown;
    connect: ReturnType<typeof vi.fn>;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
  }> = [];

  const createdGains: Array<{
    gain: {
      value: number;
      cancelScheduledValues: ReturnType<typeof vi.fn>;
      setValueAtTime: ReturnType<typeof vi.fn>;
      linearRampToValueAtTime: ReturnType<typeof vi.fn>;
    };
    connect: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
  }> = [];

  const ctx: AudioContextLike = {
    currentTime: 0,
    state: 'suspended',
    destination: {},
    resume: vi.fn(async () => {
      (ctx as { state: string }).state = 'running';
    }),
    close: vi.fn(async () => {}),
    createGain: vi.fn(() => {
      const node = {
        gain: {
          value: 1,
          cancelScheduledValues: vi.fn(),
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
        disconnect: vi.fn(),
      };
      createdGains.push(node);
      return node;
    }),
    createBufferSource: vi.fn(() => {
      const src = {
        loop: false,
        started: false,
        stopped: false,
        buffer: null as unknown,
        connect: vi.fn(),
        start: vi.fn(() => {
          src.started = true;
        }),
        stop: vi.fn(() => {
          src.stopped = true;
        }),
        disconnect: vi.fn(),
      };
      createdSources.push(src);
      return src;
    }),
    decodeAudioData: vi.fn(async () => ({ duration: 10 }) as AudioBuffer),
  };

  return { ctx, createdSources, createdGains };
}

describe('SoundEngine', () => {
  it('lazily fetches and caches buffers once per channel', async () => {
    const { ctx, createdSources } = createMockAudioContext();
    const fetchMock = vi.fn(async () => ({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(8),
    }));

    const engine = new SoundEngine({
      createContext: () => ctx,
      fetchFn: fetchMock as unknown as typeof fetch,
    });

    await engine.setChannelActive('rain', true, 0.7);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(ctx.resume).toHaveBeenCalled();
    expect(createdSources[0].loop).toBe(true);
    expect(createdSources[0].started).toBe(true);

    // Disable and re-enable: buffer should be reused without another fetch
    await engine.setChannelActive('rain', false, 0.7);
    await engine.setChannelActive('rain', true, 0.7);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('isolates load errors to the failing channel without disrupting others', async () => {
    const { ctx } = createMockAudioContext();
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('campfire')) {
        return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) };
      }
      return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) };
    });

    const engine = new SoundEngine({
      createContext: () => ctx,
      fetchFn: fetchMock as unknown as typeof fetch,
    });

    await engine.setChannelActive('campfire', true, 0.5);
    expect(engine.getChannelStatus('campfire').error).toBeTruthy();

    await engine.setChannelActive('rain', true, 0.6);
    expect(engine.getChannelStatus('rain').error).toBeNull();
    expect(engine.getChannelStatus('rain').loading).toBe(false);
  });

  it('ramps master gain down on mute/pause and restores on resume', async () => {
    const { ctx, createdGains } = createMockAudioContext();
    const fetchMock = vi.fn(async () => ({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(8),
    }));

    const engine = new SoundEngine({
      createContext: () => ctx,
      fetchFn: fetchMock as unknown as typeof fetch,
    });

    engine.setMasterVolume(0.8);
    await engine.setChannelActive('rain', true, 0.6);
    const masterGain = createdGains[0];

    engine.setPaused(true);
    expect(masterGain.gain.linearRampToValueAtTime).toHaveBeenLastCalledWith(0, expect.any(Number));

    engine.setPaused(false);
    expect(masterGain.gain.linearRampToValueAtTime).toHaveBeenLastCalledWith(0.8, expect.any(Number));
  });

  it('plays the chime buffer once without looping', async () => {
    const { ctx, createdSources } = createMockAudioContext();
    const fetchMock = vi.fn(async () => ({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(8),
    }));

    const engine = new SoundEngine({
      createContext: () => ctx,
      fetchFn: fetchMock as unknown as typeof fetch,
    });

    await engine.playChime();
    expect(createdSources).toHaveLength(1);
    expect(createdSources[0].loop).toBe(false);
    expect(createdSources[0].started).toBe(true);
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npx vitest run src/audio/soundEngine.test.ts`
Expected: FAIL with module `./soundEngine` not found.

**Step 3: Implement `src/audio/soundEngine.ts`**

```ts
import { CHIME_SRC, SOUND_CHANNELS, type SoundChannelId } from '../core/presets';

const FADE_SECONDS = 0.1;

export interface AudioParamLike {
  value: number;
  cancelScheduledValues(startTime: number): void;
  setValueAtTime(value: number, startTime: number): void;
  linearRampToValueAtTime(value: number, endTime: number): void;
}

export interface GainNodeLike {
  gain: AudioParamLike;
  connect(destination: unknown): void;
  disconnect(): void;
}

export interface BufferSourceLike {
  loop: boolean;
  buffer: AudioBuffer | null;
  connect(destination: unknown): void;
  start(when?: number): void;
  stop(when?: number): void;
  disconnect(): void;
}

export interface AudioContextLike {
  currentTime: number;
  state: string;
  destination: unknown;
  resume(): Promise<void>;
  close(): Promise<void>;
  createGain(): GainNodeLike;
  createBufferSource(): BufferSourceLike;
  decodeAudioData(audioData: ArrayBuffer): Promise<AudioBuffer>;
}

export interface ChannelStatus {
  loading: boolean;
  error: string | null;
}

interface ChannelRecord {
  src: string;
  buffer: AudioBuffer | null;
  source: BufferSourceLike | null;
  gain: GainNodeLike | null;
  volume: number;
  active: boolean;
  loading: boolean;
  error: string | null;
}

export interface SoundEngineOptions {
  createContext?: () => AudioContextLike;
  fetchFn?: typeof fetch;
}

export class SoundEngine {
  private ctx: AudioContextLike | null = null;
  private masterGain: GainNodeLike | null = null;
  private masterVolume = 0.75;
  private paused = true;
  private chimeBuffer: AudioBuffer | null = null;
  private readonly channels = new Map<SoundChannelId, ChannelRecord>();
  private readonly createContext: () => AudioContextLike;
  private readonly fetchFn: typeof fetch;
  private readonly onStatusChange?: (statuses: Record<SoundChannelId, ChannelStatus>) => void;

  constructor(
    options: SoundEngineOptions & {
      onStatusChange?: (statuses: Record<SoundChannelId, ChannelStatus>) => void;
    } = {},
  ) {
    this.createContext =
      options.createContext ??
      (() => {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        return new Ctx() as unknown as AudioContextLike;
      });
    this.fetchFn = options.fetchFn ?? fetch.bind(globalThis);
    this.onStatusChange = options.onStatusChange;

    for (const def of SOUND_CHANNELS) {
      this.channels.set(def.id, {
        src: def.src,
        buffer: null,
        source: null,
        gain: null,
        volume: def.defaultVolume,
        active: false,
        loading: false,
        error: null,
      });
    }
  }

  private ensureContext(): AudioContextLike {
    if (!this.ctx) {
      this.ctx = this.createContext();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.paused ? 0 : this.masterVolume;
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private async resumeContext(): Promise<AudioContextLike> {
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    return ctx;
  }

  private ramp(param: AudioParamLike, target: number, ctx: AudioContextLike): void {
    const now = ctx.currentTime;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(target, now + FADE_SECONDS);
    param.value = target;
  }

  private emitStatuses(): void {
    if (!this.onStatusChange) return;
    const snapshot = {} as Record<SoundChannelId, ChannelStatus>;
    for (const [id, rec] of this.channels.entries()) {
      snapshot[id] = { loading: rec.loading, error: rec.error };
    }
    this.onStatusChange(snapshot);
  }

  public getChannelStatus(id: SoundChannelId): ChannelStatus {
    const rec = this.channels.get(id);
    if (!rec) return { loading: false, error: 'Unknown channel' };
    return { loading: rec.loading, error: rec.error };
  }

  public setMasterVolume(volume: number): void {
    this.masterVolume = Math.min(1, Math.max(0, volume));
    if (this.ctx && this.masterGain && !this.paused) {
      this.ramp(this.masterGain.gain, this.masterVolume, this.ctx);
    }
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (this.ctx && this.masterGain) {
      this.ramp(this.masterGain.gain, paused ? 0 : this.masterVolume, this.ctx);
    }
  }

  public setChannelVolume(id: SoundChannelId, volume: number): void {
    const rec = this.channels.get(id);
    if (!rec) return;
    rec.volume = Math.min(1, Math.max(0, volume));
    if (this.ctx && rec.gain && rec.active) {
      this.ramp(rec.gain.gain, rec.volume, this.ctx);
    }
  }

  private async loadBuffer(src: string, ctx: AudioContextLike): Promise<AudioBuffer> {
    const response = await this.fetchFn(src);
    if (!response.ok) {
      throw new Error(`Failed to load sound (${response.status})`);
    }
    const arrayBuffer = await response.arrayBuffer();
    return ctx.decodeAudioData(arrayBuffer);
  }

  public async setChannelActive(id: SoundChannelId, active: boolean, volume: number): Promise<void> {
    const rec = this.channels.get(id);
    if (!rec) return;
    rec.volume = Math.min(1, Math.max(0, volume));
    rec.active = active;

    if (!active) {
      if (this.ctx && rec.gain) {
        this.ramp(rec.gain.gain, 0, this.ctx);
      }
      return;
    }

    const ctx = await this.resumeContext();
    if (!rec.buffer) {
      rec.loading = true;
      rec.error = null;
      this.emitStatuses();
      try {
        rec.buffer = await this.loadBuffer(rec.src, ctx);
        rec.loading = false;
        this.emitStatuses();
      } catch (err) {
        rec.loading = false;
        rec.active = false;
        rec.error = err instanceof Error ? err.message : 'Unable to load audio';
        this.emitStatuses();
        return;
      }
    }

    if (!rec.active) return;

    if (!rec.gain) {
      rec.gain = ctx.createGain();
      rec.gain.gain.value = 0;
      rec.gain.connect(this.masterGain!);
    }

    if (!rec.source) {
      const source = ctx.createBufferSource();
      source.buffer = rec.buffer;
      source.loop = true;
      source.connect(rec.gain);
      source.start(0);
      rec.source = source;
    }

    this.ramp(rec.gain.gain, rec.volume, ctx);
  }

  public async playChime(volume = 0.7): Promise<void> {
    try {
      const ctx = await this.resumeContext();
      if (!this.chimeBuffer) {
        this.chimeBuffer = await this.loadBuffer(CHIME_SRC, ctx);
      }
      const source = ctx.createBufferSource();
      source.buffer = this.chimeBuffer;
      source.loop = false;
      const chimeGain = ctx.createGain();
      chimeGain.gain.value = Math.min(1, Math.max(0, volume));
      source.connect(chimeGain);
      chimeGain.connect(ctx.destination);
      source.start(0);
    } catch {
      // Non-fatal: UI pulse still communicates phase completion
    }
  }

  public dispose(): void {
    for (const rec of this.channels.values()) {
      try {
        rec.source?.stop();
        rec.source?.disconnect();
        rec.gain?.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
      rec.source = null;
      rec.gain = null;
    }
    void this.ctx?.close();
    this.ctx = null;
    this.masterGain = null;
  }
}
```

**Step 4: Run tests to verify they pass**

Run: `npx vitest run src/audio/soundEngine.test.ts`
Expected: PASS (all tests green).

**Step 5: Commit**

```powershell
git add src/audio/soundEngine.ts src/audio/soundEngine.test.ts
git commit -m "feat: add gapless Web Audio API sample engine with lazy loading"
```

---

### Task 6: React Hooks & Tauri Desktop Platform Bridge

**Files:**
- Create: `src/platform/desktop.ts`
- Create: `src/hooks/usePomodoro.ts`
- Create: `src/hooks/useSoundMixer.ts`

**Step 1: Create `src/platform/desktop.ts`**

Wraps Tauri v2 window and notification APIs safely so the app also works cleanly inside a standard browser (`vite` / preview).

```ts
import { getCurrentWindow } from '@tauri-apps/api/window';
import {
  isPermissionGranted,
  requestPermission,
  sendNotification,
} from '@tauri-apps/plugin-notification';

function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export async function minimizeWindow(): Promise<void> {
  if (!isTauriRuntime()) return;
  await getCurrentWindow().minimize();
}

export async function toggleMaximizeWindow(): Promise<void> {
  if (!isTauriRuntime()) return;
  await getCurrentWindow().toggleMaximize();
}

export async function closeWindow(): Promise<void> {
  if (!isTauriRuntime()) return;
  await getCurrentWindow().close();
}

export async function setAlwaysOnTop(enabled: boolean): Promise<void> {
  if (!isTauriRuntime()) return;
  await getCurrentWindow().setAlwaysOnTop(enabled);
}

export async function startWindowDrag(): Promise<void> {
  if (!isTauriRuntime()) return;
  await getCurrentWindow().startDragging();
}

export async function notifyPhaseComplete(title: string, body: string): Promise<void> {
  try {
    if (isTauriRuntime()) {
      let granted = await isPermissionGranted();
      if (!granted) {
        const permission = await requestPermission();
        granted = permission === 'granted';
      }
      if (granted) {
        sendNotification({ title, body });
      }
      return;
    }

    if (typeof Notification !== 'undefined') {
      if (Notification.permission === 'granted') {
        new Notification(title, { body });
      }
    }
  } catch {
    // Non-fatal fallback: in-app chime + visual pulse still trigger
  }
}
```

**Step 2: Create `src/hooks/usePomodoro.ts`**

```ts
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  applySettings,
  clampSettings,
  createInitialState,
  pauseTimer,
  resetTimer,
  skipPhase,
  startTimer,
  switchMode,
  tickTimer,
  type PhaseTransition,
  type TimerMode,
  type TimerSettings,
  type TimerState,
} from '../core/timer';

export interface UsePomodoroOptions {
  initialSettings: TimerSettings;
  onSettingsChange?: (settings: TimerSettings) => void;
  onPhaseComplete?: (transition: PhaseTransition) => void;
}

export function usePomodoro({
  initialSettings,
  onSettingsChange,
  onPhaseComplete,
}: UsePomodoroOptions) {
  const [settings, setSettings] = useState<TimerSettings>(() => clampSettings(initialSettings));
  const [timer, setTimer] = useState<TimerState>(() => createInitialState(settings));
  const [lastTransition, setLastTransition] = useState<PhaseTransition | null>(null);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const onPhaseCompleteRef = useRef(onPhaseComplete);
  onPhaseCompleteRef.current = onPhaseComplete;

  useEffect(() => {
    if (timer.status !== 'running') return;

    const id = window.setInterval(() => {
      let completed: PhaseTransition | null = null;
      setTimer((prev) => {
        const res = tickTimer(prev, settingsRef.current, Date.now());
        completed = res.completed;
        return res.state;
      });
      if (completed) {
        setLastTransition(completed);
        onPhaseCompleteRef.current?.(completed);
      }
    }, 250);

    return () => window.clearInterval(id);
  }, [timer.status]);

  useEffect(() => {
    if (!lastTransition) return;
    const timeout = window.setTimeout(() => setLastTransition(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [lastTransition]);

  const toggleStartPause = useCallback(() => {
    setTimer((prev) =>
      prev.status === 'running' ? pauseTimer(prev, Date.now()) : startTimer(prev, Date.now()),
    );
  }, []);

  const reset = useCallback(() => {
    setTimer((prev) => resetTimer(prev, settingsRef.current));
  }, []);

  const selectMode = useCallback((mode: TimerMode) => {
    setTimer((prev) => switchMode(prev, mode, settingsRef.current));
  }, []);

  const skip = useCallback(() => {
    let completed: PhaseTransition | null = null;
    setTimer((prev) => {
      const res = skipPhase(prev, settingsRef.current, Date.now());
      completed = res.completed;
      return res.state;
    });
    if (completed) {
      setLastTransition(completed);
      onPhaseCompleteRef.current?.(completed);
    }
  }, []);

  const updateSettings = useCallback(
    (next: TimerSettings) => {
      const clamped = clampSettings(next);
      setSettings(clamped);
      setTimer((prev) => applySettings(prev, clamped));
      onSettingsChange?.(clamped);
    },
    [onSettingsChange],
  );

  return {
    settings,
    timer,
    lastTransition,
    toggleStartPause,
    reset,
    selectMode,
    skip,
    updateSettings,
  };
}
```

**Step 3: Create `src/hooks/useSoundMixer.ts`**

Guarantees `isPlaying` starts `false` on launch so audio never auto-blasts on startup, while preserving saved channel selections and volumes.

```ts
import { useCallback, useEffect, useRef, useState } from 'react';
import { SoundEngine, type ChannelStatus } from '../audio/soundEngine';
import { SOUND_CHANNELS, type SoundChannelId, type SoundPreset } from '../core/presets';
import type { PersistedMixerState } from '../storage/persistence';

function createInitialStatuses(): Record<SoundChannelId, ChannelStatus> {
  const out = {} as Record<SoundChannelId, ChannelStatus>;
  for (const ch of SOUND_CHANNELS) {
    out[ch.id] = { loading: false, error: null };
  }
  return out;
}

export function useSoundMixer(
  initialMixer: PersistedMixerState,
  onMixerChange?: (mixer: PersistedMixerState) => void,
) {
  const [mixer, setMixer] = useState<PersistedMixerState>(initialMixer);
  const [isPlaying, setIsPlaying] = useState(false);
  const [statuses, setStatuses] = useState<Record<SoundChannelId, ChannelStatus>>(
    createInitialStatuses,
  );

  const engineRef = useRef<SoundEngine | null>(null);
  const mixerRef = useRef(mixer);
  mixerRef.current = mixer;

  useEffect(() => {
    const engine = new SoundEngine({
      onStatusChange: (next) => setStatuses(next),
    });
    engine.setMasterVolume(initialMixer.masterVolume);
    engine.setPaused(true);
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const syncChange = useCallback(
    (next: PersistedMixerState) => {
      setMixer(next);
      onMixerChange?.(next);
    },
    [onMixerChange],
  );

  const startSelectedChannels = useCallback(async (state: PersistedMixerState) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setMasterVolume(state.masterVolume);
    engine.setPaused(false);
    await Promise.all(
      SOUND_CHANNELS.map((ch) => {
        const entry = state.channels[ch.id];
        return engine.setChannelActive(ch.id, entry.selected, entry.volume);
      }),
    );
  }, []);

  const togglePlayAll = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (isPlaying) {
      setIsPlaying(false);
      engine.setPaused(true);
      return;
    }
    setIsPlaying(true);
    await startSelectedChannels(mixerRef.current);
  }, [isPlaying, startSelectedChannels]);

  const pauseForBreak = useCallback(() => {
    if (!mixerRef.current.autoPauseOnBreak) return;
    setIsPlaying(false);
    engineRef.current?.setPaused(true);
  }, []);

  const setMasterVolume = useCallback(
    (volume: number) => {
      const clamped = Math.min(1, Math.max(0, volume));
      engineRef.current?.setMasterVolume(clamped);
      syncChange({ ...mixerRef.current, masterVolume: clamped });
    },
    [syncChange],
  );

  const setAutoPauseOnBreak = useCallback(
    (enabled: boolean) => {
      syncChange({ ...mixerRef.current, autoPauseOnBreak: enabled });
    },
    [syncChange],
  );

  const toggleChannel = useCallback(
    async (id: SoundChannelId) => {
      const prev = mixerRef.current;
      const cur = prev.channels[id];
      const nextSelected = !cur.selected;
      const next: PersistedMixerState = {
        ...prev,
        channels: {
          ...prev.channels,
          [id]: { ...cur, selected: nextSelected },
        },
      };
      syncChange(next);

      const engine = engineRef.current;
      if (!engine) return;

      if (nextSelected && !isPlaying) {
        setIsPlaying(true);
        await startSelectedChannels(next);
        return;
      }

      await engine.setChannelActive(id, nextSelected, cur.volume);
    },
    [isPlaying, startSelectedChannels, syncChange],
  );

  const setChannelVolume = useCallback(
    (id: SoundChannelId, volume: number) => {
      const clamped = Math.min(1, Math.max(0, volume));
      const prev = mixerRef.current;
      const cur = prev.channels[id];
      engineRef.current?.setChannelVolume(id, clamped);
      syncChange({
        ...prev,
        channels: {
          ...prev.channels,
          [id]: { ...cur, volume: clamped },
        },
      });
    },
    [syncChange],
  );

  const applyPreset = useCallback(
    async (preset: SoundPreset) => {
      const prev = mixerRef.current;
      const nextChannels = { ...prev.channels };
      let hasAny = false;
      for (const ch of SOUND_CHANNELS) {
        const level = preset.levels[ch.id];
        if (typeof level === 'number') {
          nextChannels[ch.id] = { selected: true, volume: level };
          hasAny = true;
        } else {
          nextChannels[ch.id] = { ...prev.channels[ch.id], selected: false };
        }
      }
      const next: PersistedMixerState = { ...prev, channels: nextChannels };
      syncChange(next);

      const engine = engineRef.current;
      if (!engine) return;

      setIsPlaying(hasAny);
      engine.setPaused(!hasAny);
      await Promise.all(
        SOUND_CHANNELS.map((ch) => {
          const entry = nextChannels[ch.id];
          return engine.setChannelActive(ch.id, entry.selected, entry.volume);
        }),
      );
    },
    [syncChange],
  );

  const playChime = useCallback(async () => {
    await engineRef.current?.playChime(0.75);
  }, []);

  return {
    mixer,
    isPlaying,
    statuses,
    togglePlayAll,
    pauseForBreak,
    setMasterVolume,
    setAutoPauseOnBreak,
    toggleChannel,
    setChannelVolume,
    applyPreset,
    playChime,
  };
}
```

**Step 4: Type-check and run tests**

Run:
```powershell
npx tsc --noEmit; npm test
```
Expected: Zero TypeScript errors; all Vitest tests pass.

**Step 5: Commit**

```powershell
git add src/platform/desktop.ts src/hooks/usePomodoro.ts src/hooks/useSoundMixer.ts
git commit -m "feat: add Tauri desktop bridge and Pomodoro/sound mixer hooks"
```

---

### Task 7: Dark Glassmorphic Theme & Layout Styles

**Files:**
- Create: `src/styles/theme.css`
- Create: `src/styles/app.css`

**Step 1: Create `src/styles/theme.css`**

Defines obsidian base (`#090b12`), mode-reactive accent tokens (`focus` indigo/violet, `shortBreak` emerald/teal, `longBreak` amber/slate), frosted glass tokens, and crisp typography defaults.

```css
:root {
  --bg-base: #090b12;
  --glass-bg: rgba(20, 24, 38, 0.56);
  --glass-bg-elevated: rgba(28, 34, 52, 0.66);
  --glass-border: rgba(255, 255, 255, 0.1);
  --glass-border-strong: rgba(255, 255, 255, 0.18);
  --text-primary: #f4f6fb;
  --text-secondary: rgba(226, 232, 245, 0.66);
  --text-muted: rgba(200, 210, 230, 0.44);

  --accent: #818cf8;
  --accent-strong: #6366f1;
  --accent-glow: rgba(99, 102, 241, 0.34);
  --ambient-a: rgba(99, 102, 241, 0.24);
  --ambient-b: rgba(139, 92, 246, 0.18);
  --ambient-c: rgba(30, 41, 82, 0.28);

  --radius-lg: 22px;
  --radius-md: 14px;
  --radius-sm: 10px;
  --radius-pill: 999px;

  font-family: 'Segoe UI Variable', 'Segoe UI', Inter, system-ui, -apple-system, sans-serif;
  color: var(--text-primary);
  background: var(--bg-base);
  -webkit-font-smoothing: antialiased;
  user-select: none;
}

[data-mode='shortBreak'] {
  --accent: #34d399;
  --accent-strong: #10b981;
  --accent-glow: rgba(16, 185, 129, 0.32);
  --ambient-a: rgba(16, 185, 129, 0.22);
  --ambient-b: rgba(20, 184, 166, 0.18);
  --ambient-c: rgba(15, 58, 60, 0.28);
}

[data-mode='longBreak'] {
  --accent: #fbbf24;
  --accent-strong: #f59e0b;
  --accent-glow: rgba(245, 158, 11, 0.3);
  --ambient-a: rgba(245, 158, 11, 0.2);
  --ambient-b: rgba(148, 163, 184, 0.16);
  --ambient-c: rgba(64, 48, 28, 0.28);
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

html,
body,
#root {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--bg-base);
}
```

**Step 2: Create `src/styles/app.css`**

Includes animated radial background layer, custom frameless title bar, 2-column glass dashboard grid, SVG progress ring, styled range sliders, channel rows, preset chips, completion pulse toast, and Settings modal. Ensure clean fit at both `920×620` and `720×520`.

**Step 3: Commit**

```powershell
git add src/styles/theme.css src/styles/app.css
git commit -m "style: add dark glassmorphic theme and responsive dashboard layout"
```

---

### Task 8: Dashboard UI Components & App Wiring

**Files:**
- Create: `src/components/TitleBar.tsx`
- Create: `src/components/TimerCard.tsx`
- Create: `src/components/SoundMixerCard.tsx`
- Create: `src/components/SettingsModal.tsx`
- Create: `src/App.tsx`
- Create: `src/main.tsx`

**Step 1: Implement each focused component**

- **`TitleBar.tsx`**: Custom frameless header (`data-tauri-drag-region`) showing the **Lumina Focus** logo mark, Always-on-Top pin toggle (`Pin`), Settings trigger (`Settings`), and window controls (`Minus`, `Square`, `X`). Calls `src/platform/desktop.ts`.
- **`TimerCard.tsx`**: Mode switcher pills (`Focus`, `Short Break`, `Long Break`), circular SVG progress ring (`strokeDashoffset` bound to `remainingMs / durationMs`), crisp tabular-nums countdown via `formatTime`, cycle readout (`Cycle X of Y`), **Start / Pause**, **Reset**, and **Skip** buttons, plus subtle pulse when `justCompleted` is true.
- **`SoundMixerCard.tsx`**: Header with Master Volume slider, global Play/Pause/Mute toggle, and `Auto-pause on break` toggle; 6 nature sound channel rows with `lucide-react` icons (`CloudRain`, `Wind`, `Waves`, `Flame`, `CloudLightning`, `Droplets`), active toggle, individual volume slider, subtle loading spinner or inline error label; quick preset buttons (*Rainy Cabin*, *Ocean Breeze*, *Deep Focus*, *Clear All*).
- **`SettingsModal.tsx`**: Number inputs for Focus (`1–180`), Short Break (`1–60`), Long Break (`1–60`), Cycles before Long Break (`1–12`), toggles for Auto-start next session, Session-end chime, and Desktop notification. Closes on backdrop click, Close button, or `Escape`. Clamps on Save via `clampSettings`.
- **`App.tsx`**: Loads `loadPersistedState()` once, wires `usePomodoro` + `useSoundMixer` with debounced `savePersistedState()` (~250 ms), handles `onPhaseComplete` (chime + native Windows notification + `pauseForBreak` when transitioning to `shortBreak` or `longBreak`), manages Always-on-Top and Settings modal open state, binds `Space` keyboard shortcut (ignored inside inputs or while modal is open), and renders the in-app completion banner.
- **`main.tsx`**: Imports `theme.css` and `app.css`, mounts `<StrictMode><App /></StrictMode>`.

**Step 2: Type-check, run tests, and build frontend**

Run:
```powershell
npx tsc --noEmit; npm test; npm run build
```
Expected: Zero TS errors, all Vitest unit tests pass, Vite writes `dist/` including `dist/sounds/*.mp3`.

**Step 3: Commit**

```powershell
git add src/components/ src/App.tsx src/main.tsx
git commit -m "feat: implement glassmorphic dashboard UI and wire app state"
```

---

### Task 9: End-to-End & Native Windows Tauri Build Verification

**Files:**
- Verify: `dist/sounds/*.mp3`
- Verify: `src-tauri/target/release/pomodoro-desktop.exe` (and/or installer bundle)

**Step 1: Verify bundled sounds in production `dist/`**

Run:
```powershell
Get-ChildItem 'dist\sounds\*.mp3' | Select-Object Name, Length
```
Expected: All 7 real `.mp3` recordings copied cleanly into `dist/sounds/`.

**Step 2: Run full test & production desktop build**

Run:
```powershell
npm test; npm run tauri build
```
Expected:
- All Vitest unit tests pass.
- `tsc --noEmit && vite build` succeeds.
- Rust compiles release binary and Tauri produces the native Windows executable (`src-tauri/target/release/pomodoro-desktop.exe`) and installers in `src-tauri/target/release/bundle/`.

**Step 3: Smoke-check built executable**

Verify executable exists and report exact path & size, and confirm `git status` is clean.

```powershell
Get-Item 'src-tauri\target\release\pomodoro-desktop.exe' | Select-Object FullName, Length; git status --short
```
Expected: Executable present, clean working tree.
