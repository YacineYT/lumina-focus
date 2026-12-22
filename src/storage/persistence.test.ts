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

  it('fills defaults for newly added channels when loading older v1 payloads', () => {
    const defaults = createDefaultPersistedState();
    const storage = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        version: 1,
        settings: DEFAULT_SETTINGS,
        mixer: {
          masterVolume: 0.7,
          autoPauseOnBreak: true,
          channels: {
            rain: { selected: true, volume: 0.5 },
            'forest-wind': { selected: false, volume: 0.5 },
            'ocean-waves': { selected: false, volume: 0.6 },
            campfire: { selected: false, volume: 0.55 },
            thunderstorm: { selected: false, volume: 0.35 },
            'flowing-river': { selected: false, volume: 0.55 },
          },
        },
      }),
    });

    const loaded = loadPersistedState(storage);
    expect(Object.keys(loaded.mixer.channels)).toHaveLength(12);
    expect(loaded.mixer.channels.rain).toEqual({ selected: true, volume: 0.5 });
    expect(loaded.mixer.channels['rain-on-window']).toEqual(defaults.mixer.channels['rain-on-window']);
    expect(loaded.mixer.channels['morning-birds']).toEqual(defaults.mixer.channels['morning-birds']);
    expect(loaded.mixer.channels['night-crickets']).toEqual(defaults.mixer.channels['night-crickets']);
    expect(loaded.mixer.channels['coffee-shop']).toEqual(defaults.mixer.channels['coffee-shop']);
    expect(loaded.mixer.channels['train-ride']).toEqual(defaults.mixer.channels['train-ride']);
    expect(loaded.mixer.channels['vinyl-crackle']).toEqual(defaults.mixer.channels['vinyl-crackle']);
  });
});
