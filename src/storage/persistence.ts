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
