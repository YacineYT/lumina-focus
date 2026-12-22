import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DESKTOP_ENV,
  WINDOW_PROFILE_STORAGE_KEY,
  loadWindowProfileMode,
  resolveWindowBehavior,
  saveWindowProfileMode,
  type DesktopEnvironmentInfo,
} from './desktopProfile';

const umbrielEnv: DesktopEnvironmentInfo = {
  os: 'linux',
  sessionType: 'wayland',
  desktop: 'Umbriel',
  isDetectedTiling: true,
  supportsAlwaysOnTop: false,
  supportsWindowMinimize: false,
  supportsProgrammaticResize: false,
};

const kdeWaylandEnv: DesktopEnvironmentInfo = {
  os: 'linux',
  sessionType: 'wayland',
  desktop: 'KDE Plasma',
  isDetectedTiling: false,
  supportsAlwaysOnTop: false,
  supportsWindowMinimize: true,
  supportsProgrammaticResize: true,
};

const kdeX11Env: DesktopEnvironmentInfo = {
  os: 'linux',
  sessionType: 'x11',
  desktop: 'KDE Plasma',
  isDetectedTiling: false,
  supportsAlwaysOnTop: true,
  supportsWindowMinimize: true,
  supportsProgrammaticResize: true,
};

describe('desktopProfile', () => {
  it('uses tiling behavior automatically on Umbriel/Niri/Hyprland', () => {
    const behavior = resolveWindowBehavior(umbrielEnv, 'auto');
    expect(behavior.isLinux).toBe(true);
    expect(behavior.effectiveProfile).toBe('tiling');
    expect(behavior.showWindowControls).toBe(false);
    expect(behavior.allowMinimize).toBe(false);
    expect(behavior.allowMaximize).toBe(false);
    expect(behavior.allowProgrammaticResize).toBe(false);
    expect(behavior.autoPinOnCompact).toBe(false);
    expect(behavior.summaryLabel).toBe('Umbriel · Wayland · Tiling');
  });

  it('uses floating behavior on KDE/GNOME/COSMIC Wayland with honest pin behavior', () => {
    const behavior = resolveWindowBehavior(kdeWaylandEnv, 'auto');
    expect(behavior.isLinux).toBe(true);
    expect(behavior.effectiveProfile).toBe('floating');
    expect(behavior.showWindowControls).toBe(true);
    expect(behavior.allowMinimize).toBe(true);
    expect(behavior.allowMaximize).toBe(true);
    expect(behavior.allowProgrammaticResize).toBe(true);
    expect(behavior.supportsAlwaysOnTop).toBe(false);
    expect(behavior.autoPinOnCompact).toBe(false);
  });

  it('enables always-on-top and auto-pin on X11 floating desktops and Windows/macOS', () => {
    const x11 = resolveWindowBehavior(kdeX11Env, 'auto');
    expect(x11.supportsAlwaysOnTop).toBe(true);
    expect(x11.autoPinOnCompact).toBe(true);

    const native = resolveWindowBehavior(DEFAULT_DESKTOP_ENV, 'auto');
    expect(native.isLinux).toBe(false);
    expect(native.showWindowControls).toBe(true);
    expect(native.allowProgrammaticResize).toBe(true);
    expect(native.autoPinOnCompact).toBe(true);
  });

  it('allows overriding Auto with Tiling or Floating on Linux', () => {
    const forcedFloating = resolveWindowBehavior(umbrielEnv, 'floating');
    expect(forcedFloating.effectiveProfile).toBe('floating');
    expect(forcedFloating.allowProgrammaticResize).toBe(true);
    expect(forcedFloating.showWindowControls).toBe(true);

    const forcedTiling = resolveWindowBehavior(kdeWaylandEnv, 'tiling');
    expect(forcedTiling.effectiveProfile).toBe('tiling');
    expect(forcedTiling.allowProgrammaticResize).toBe(false);
    expect(forcedTiling.showWindowControls).toBe(false);
  });

  it('persists and validates the selected window profile mode', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    };
    expect(loadWindowProfileMode(storage)).toBe('auto');
    saveWindowProfileMode('tiling', storage);
    expect(store.get(WINDOW_PROFILE_STORAGE_KEY)).toBe('tiling');
    expect(loadWindowProfileMode(storage)).toBe('tiling');
    store.set(WINDOW_PROFILE_STORAGE_KEY, 'invalid');
    expect(loadWindowProfileMode(storage)).toBe('auto');
  });
});
