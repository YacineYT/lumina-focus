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
  savedRemainingMs: Partial<Record<TimerMode, number>>;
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
    savedRemainingMs: {},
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
  const nextSaved = { ...state.savedRemainingMs };
  delete nextSaved[state.mode];
  return {
    ...state,
    status: 'idle',
    remainingMs: durationMs,
    durationMs,
    targetEndMs: null,
    savedRemainingMs: nextSaved,
  };
}

export function switchMode(
  state: TimerState,
  mode: TimerMode,
  settings: TimerSettings,
  nowMs: number = Date.now(),
): TimerState {
  if (mode === state.mode) {
    return state;
  }

  const currentRemaining =
    state.status === 'running' && state.targetEndMs !== null
      ? Math.max(0, state.targetEndMs - nowMs)
      : state.remainingMs;

  const nextSaved = { ...state.savedRemainingMs };
  if (currentRemaining > 0 && currentRemaining < state.durationMs) {
    nextSaved[state.mode] = currentRemaining;
  } else {
    delete nextSaved[state.mode];
  }

  const nextDurationMs = getModeDurationMs(mode, settings);
  const restored = nextSaved[mode];
  if (typeof restored === 'number' && restored > 0 && restored < nextDurationMs) {
    return {
      ...state,
      mode,
      status: 'paused',
      remainingMs: restored,
      durationMs: nextDurationMs,
      targetEndMs: null,
      savedRemainingMs: nextSaved,
    };
  }

  delete nextSaved[mode];
  return {
    ...state,
    mode,
    status: 'idle',
    remainingMs: nextDurationMs,
    durationMs: nextDurationMs,
    targetEndMs: null,
    savedRemainingMs: nextSaved,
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
  const nextSaved = { ...state.savedRemainingMs };
  delete nextSaved[completedMode];
  delete nextSaved[nextMode];

  return {
    state: {
      mode: nextMode,
      status: autoStart ? 'running' : 'idle',
      remainingMs: nextDurationMs,
      durationMs: nextDurationMs,
      targetEndMs: autoStart ? nowMs + nextDurationMs : null,
      completedFocusCycles,
      currentCycle,
      savedRemainingMs: nextSaved,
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
  const nextSaved: Partial<Record<TimerMode, number>> = {};
  for (const mode of ['focus', 'shortBreak', 'longBreak'] as const) {
    const saved = state.savedRemainingMs[mode];
    const modeDuration = getModeDurationMs(mode, settings);
    if (typeof saved === 'number' && saved > 0 && saved < modeDuration) {
      nextSaved[mode] = saved;
    }
  }

  if (state.status !== 'idle') {
    return {
      ...state,
      savedRemainingMs: nextSaved,
    };
  }
  const durationMs = getModeDurationMs(state.mode, settings);
  return {
    ...state,
    durationMs,
    remainingMs: durationMs,
    currentCycle: Math.min(state.currentCycle, settings.cyclesBeforeLongBreak),
    savedRemainingMs: nextSaved,
  };
}

export function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
