export type WindowProfileMode = 'auto' | 'tiling' | 'floating';
export type EffectiveWindowProfile = 'tiling' | 'floating';

export interface DesktopEnvironmentInfo {
  os: string;
  sessionType: string;
  desktop: string;
  isDetectedTiling: boolean;
  supportsAlwaysOnTop: boolean;
  supportsWindowMinimize: boolean;
  supportsProgrammaticResize: boolean;
}

export interface ResolvedWindowBehavior {
  isLinux: boolean;
  isWayland: boolean;
  desktop: string;
  sessionType: string;
  detectedProfile: EffectiveWindowProfile;
  effectiveProfile: EffectiveWindowProfile;
  showWindowControls: boolean;
  allowMinimize: boolean;
  allowMaximize: boolean;
  allowDoubleClickMaximize: boolean;
  allowProgrammaticResize: boolean;
  supportsAlwaysOnTop: boolean;
  autoPinOnCompact: boolean;
  summaryLabel: string;
  pinTooltip: string;
  compactTooltip: string;
}

export const WINDOW_PROFILE_STORAGE_KEY = 'lumina_focus_window_profile_v1';

export const DEFAULT_DESKTOP_ENV: DesktopEnvironmentInfo = {
  os: 'native',
  sessionType: 'native',
  desktop: 'Desktop',
  isDetectedTiling: false,
  supportsAlwaysOnTop: true,
  supportsWindowMinimize: true,
  supportsProgrammaticResize: true,
};

export function resolveWindowBehavior(
  env: DesktopEnvironmentInfo,
  mode: WindowProfileMode = 'auto',
): ResolvedWindowBehavior {
  const isLinux = env.os === 'linux';
  const isWayland = isLinux && env.sessionType === 'wayland';
  const detectedProfile: EffectiveWindowProfile = env.isDetectedTiling ? 'tiling' : 'floating';
  const effectiveProfile: EffectiveWindowProfile = mode === 'auto' ? detectedProfile : mode;

  const isTiling = isLinux && effectiveProfile === 'tiling';
  const supportsAlwaysOnTop = env.supportsAlwaysOnTop;
  const allowMinimize = !isTiling && env.supportsWindowMinimize;
  const allowMaximize = !isTiling;
  const allowProgrammaticResize = !isTiling;
  const autoPinOnCompact = supportsAlwaysOnTop && !isTiling;

  const sessionPretty =
    env.sessionType === 'wayland'
      ? 'Wayland'
      : env.sessionType === 'x11'
        ? 'X11'
        : env.sessionType === 'native'
          ? 'Native'
          : 'Unknown';

  const profilePretty = effectiveProfile === 'tiling' ? 'Tiling' : 'Floating';
  const summaryLabel = isLinux
    ? `${env.desktop} · ${sessionPretty} · ${profilePretty}`
    : `${env.desktop}`;

  const pinTooltip = supportsAlwaysOnTop
    ? 'Pin window on top'
    : 'Wayland limits app-controlled Always-on-Top — use a compositor rule or keybind';

  const compactTooltip = isTiling
    ? 'Mini timer layout (keeps your tile/window size)'
    : 'Mini timer view (Keep on top)';

  return {
    isLinux,
    isWayland,
    desktop: env.desktop,
    sessionType: env.sessionType,
    detectedProfile,
    effectiveProfile,
    showWindowControls: !isTiling,
    allowMinimize,
    allowMaximize,
    allowDoubleClickMaximize: allowMaximize,
    allowProgrammaticResize,
    supportsAlwaysOnTop,
    autoPinOnCompact,
    summaryLabel,
    pinTooltip,
    compactTooltip,
  };
}

export function loadWindowProfileMode(storage?: Pick<Storage, 'getItem'>): WindowProfileMode {
  const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!target) return 'auto';
  try {
    const raw = target.getItem(WINDOW_PROFILE_STORAGE_KEY);
    if (raw === 'tiling' || raw === 'floating' || raw === 'auto') {
      return raw;
    }
  } catch {
    // Ignore storage errors
  }
  return 'auto';
}

export function saveWindowProfileMode(
  mode: WindowProfileMode,
  storage?: Pick<Storage, 'setItem'>,
): void {
  const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!target) return;
  try {
    target.setItem(WINDOW_PROFILE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage errors
  }
}
