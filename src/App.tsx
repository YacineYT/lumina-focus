import { useCallback, useEffect, useRef, useState } from 'react';
import { BellRing } from 'lucide-react';
import { MiniTimerView } from './components/MiniTimerView';
import { SettingsModal } from './components/SettingsModal';
import { SoundMixerCard } from './components/SoundMixerCard';
import { TimerCard } from './components/TimerCard';
import { TitleBar } from './components/TitleBar';
import {
  DEFAULT_DESKTOP_ENV,
  loadWindowProfileMode,
  resolveWindowBehavior,
  saveWindowProfileMode,
  type DesktopEnvironmentInfo,
  type WindowProfileMode,
} from './core/desktopProfile';
import { SOUND_CHANNELS } from './core/presets';
import type { PhaseTransition, TimerMode, TimerSettings } from './core/timer';
import { usePomodoro } from './hooks/usePomodoro';
import { useSoundMixer } from './hooks/useSoundMixer';
import {
  getDesktopEnvironmentInfo,
  getWindowLogicalSize,
  notifyPhaseComplete,
  setAlwaysOnTop,
  setWindowLogicalSize,
} from './platform/desktop';
import {
  loadPersistedState,
  savePersistedState,
  type PersistedAppState,
  type PersistedMixerState,
} from './storage/persistence';

const MODE_LABELS: Record<TimerMode, string> = {
  focus: 'Focus',
  shortBreak: 'Short Break',
  longBreak: 'Long Break',
};

function phaseMessage(transition: PhaseTransition): { title: string; body: string } {
  if (transition.completedMode === 'focus') {
    const nextLabel = MODE_LABELS[transition.nextMode];
    return {
      title: 'Focus session complete',
      body: `Great work! Time for a ${nextLabel.toLowerCase()}.`,
    };
  }
  return {
    title: `${MODE_LABELS[transition.completedMode]} finished`,
    body: 'Ready to jump back into focus?',
  };
}

export function App() {
  const initialStateRef = useRef<PersistedAppState | null>(null);
  if (!initialStateRef.current) {
    initialStateRef.current = loadPersistedState();
  }
  const persistedRef = useRef<PersistedAppState>(initialStateRef.current);
  const saveTimeoutRef = useRef<number | null>(null);

  const [alwaysOnTop, setAlwaysOnTopState] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isCompactManual, setIsCompactManual] = useState(false);
  const [desktopEnv, setDesktopEnv] = useState<DesktopEnvironmentInfo>(DEFAULT_DESKTOP_ENV);
  const [windowProfileMode, setWindowProfileMode] = useState<WindowProfileMode>(() =>
    loadWindowProfileMode(),
  );
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 920,
    height: typeof window !== 'undefined' ? window.innerHeight : 620,
  }));

  const prevSizeRef = useRef<{ width: number; height: number }>({ width: 920, height: 620 });
  const prevViewportSmallRef = useRef<boolean>(
    typeof window !== 'undefined' ? window.innerWidth <= 500 || window.innerHeight <= 380 : false,
  );
  const prevAlwaysOnTopRef = useRef(false);
  const autoPinnedRef = useRef(false);

  const windowBehavior = resolveWindowBehavior(desktopEnv, windowProfileMode);

  useEffect(() => {
    let active = true;
    void getDesktopEnvironmentInfo().then((info) => {
      if (active) setDesktopEnv(info);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleWindowProfileModeChange = useCallback((mode: WindowProfileMode) => {
    setWindowProfileMode(mode);
    saveWindowProfileMode(mode);
  }, []);

  const isSmallViewport = viewport.width <= 500 || viewport.height <= 380;
  const showMiniView = isSmallViewport || isCompactManual;

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const nowSmall = width <= 500 || height <= 380;
      const wasSmall = prevViewportSmallRef.current;
      prevViewportSmallRef.current = nowSmall;
      setViewport({ width, height });
      if (!nowSmall) {
        prevSizeRef.current = { width, height };
        if (wasSmall) {
          setIsCompactManual(false);
        }
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const scheduleSave = useCallback(() => {
    if (saveTimeoutRef.current !== null) {
      window.clearTimeout(saveTimeoutRef.current);
    }
    saveTimeoutRef.current = window.setTimeout(() => {
      savePersistedState(persistedRef.current);
      saveTimeoutRef.current = null;
    }, 250);
  }, []);

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current !== null) {
        window.clearTimeout(saveTimeoutRef.current);
        savePersistedState(persistedRef.current);
      }
    };
  }, []);

  const handleMixerChange = useCallback(
    (nextMixer: PersistedMixerState) => {
      persistedRef.current = { ...persistedRef.current, mixer: nextMixer };
      scheduleSave();
    },
    [scheduleSave],
  );

  const handleSettingsChange = useCallback(
    (nextSettings: TimerSettings) => {
      persistedRef.current = { ...persistedRef.current, settings: nextSettings };
      scheduleSave();
    },
    [scheduleSave],
  );

  const soundMixer = useSoundMixer(initialStateRef.current.mixer, handleMixerChange);
  const soundMixerRef = useRef(soundMixer);
  soundMixerRef.current = soundMixer;

  const settingsForCompleteRef = useRef<TimerSettings>(initialStateRef.current.settings);

  const handlePhaseComplete = useCallback((transition: PhaseTransition) => {
    const activeSettings = settingsForCompleteRef.current;
    const msg = phaseMessage(transition);

    if (activeSettings.chimeEnabled) {
      void soundMixerRef.current.playChime();
    }
    if (activeSettings.notificationsEnabled) {
      void notifyPhaseComplete(msg.title, msg.body);
    }
    if (transition.nextMode === 'shortBreak' || transition.nextMode === 'longBreak') {
      soundMixerRef.current.pauseForBreak();
    }
  }, []);

  const pomodoro = usePomodoro({
    initialSettings: initialStateRef.current.settings,
    onSettingsChange: handleSettingsChange,
    onPhaseComplete: handlePhaseComplete,
  });

  settingsForCompleteRef.current = pomodoro.settings;

  const handleToggleAlwaysOnTop = useCallback(() => {
    if (!windowBehavior.supportsAlwaysOnTop) return;
    autoPinnedRef.current = false;
    setAlwaysOnTopState((prev) => {
      const next = !prev;
      void setAlwaysOnTop(next);
      return next;
    });
  }, [windowBehavior.supportsAlwaysOnTop]);

  const handleEnterCompact = useCallback(() => {
    void (async () => {
      if (windowBehavior.allowProgrammaticResize) {
        const current = await getWindowLogicalSize();
        if (current && current.width > 500 && current.height > 380) {
          prevSizeRef.current = current;
        }
      }
      prevAlwaysOnTopRef.current = alwaysOnTop;
      if (windowBehavior.autoPinOnCompact && !alwaysOnTop) {
        autoPinnedRef.current = true;
        setAlwaysOnTopState(true);
        void setAlwaysOnTop(true);
      } else {
        autoPinnedRef.current = false;
      }
      setSettingsOpen(false);
      setIsCompactManual(true);
      if (windowBehavior.allowProgrammaticResize) {
        await setWindowLogicalSize(290, 300);
      }
    })();
  }, [alwaysOnTop, windowBehavior.allowProgrammaticResize, windowBehavior.autoPinOnCompact]);

  const handleExitCompact = useCallback(() => {
    setIsCompactManual(false);
    if (autoPinnedRef.current) {
      autoPinnedRef.current = false;
      const restorePin = prevAlwaysOnTopRef.current;
      setAlwaysOnTopState(restorePin);
      if (windowBehavior.supportsAlwaysOnTop) {
        void setAlwaysOnTop(restorePin);
      }
    }
    if (windowBehavior.allowProgrammaticResize) {
      const target = prevSizeRef.current;
      const width = Math.max(820, target.width);
      const height = Math.max(560, target.height);
      void setWindowLogicalSize(width, height);
    }
  }, [windowBehavior.allowProgrammaticResize, windowBehavior.supportsAlwaysOnTop]);

  const hasActiveSounds = SOUND_CHANNELS.some((ch) => soundMixer.mixer.channels[ch.id].selected);

  // Spacebar toggles Start/Pause when not typing or inside Settings modal
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.repeat) return;
      if (settingsOpen) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button') {
        return;
      }
      event.preventDefault();
      pomodoro.toggleStartPause();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [settingsOpen, pomodoro]);

  const toast = pomodoro.lastTransition ? phaseMessage(pomodoro.lastTransition) : null;

  return (
    <div
      className={`app-shell ${showMiniView ? 'is-compact' : ''} ${windowBehavior.effectiveProfile === 'tiling' && windowBehavior.isLinux ? 'is-tiling' : ''}`}
      data-mode={pomodoro.timer.mode}
    >
      <div className="ambient-layer" aria-hidden="true">
        <div className="ambient-orb ambient-orb-1" />
        <div className="ambient-orb ambient-orb-2" />
        <div className="ambient-orb ambient-orb-3" />
      </div>

      {showMiniView ? (
        <MiniTimerView
          timer={pomodoro.timer}
          settings={pomodoro.settings}
          justCompleted={Boolean(pomodoro.lastTransition)}
          alwaysOnTop={alwaysOnTop}
          windowBehavior={windowBehavior}
          hasActiveSounds={hasActiveSounds}
          isSoundPlaying={soundMixer.isPlaying}
          onToggleAlwaysOnTop={handleToggleAlwaysOnTop}
          onExitCompact={handleExitCompact}
          onSelectMode={pomodoro.selectMode}
          onToggleStartPause={pomodoro.toggleStartPause}
          onReset={pomodoro.reset}
          onSkip={pomodoro.skip}
          onToggleSound={() => void soundMixer.togglePlayAll()}
        />
      ) : (
        <>
          <TitleBar
            alwaysOnTop={alwaysOnTop}
            windowBehavior={windowBehavior}
            onToggleAlwaysOnTop={handleToggleAlwaysOnTop}
            onEnterCompact={handleEnterCompact}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          <main className="dashboard">
            <TimerCard
              timer={pomodoro.timer}
              settings={pomodoro.settings}
              justCompleted={Boolean(pomodoro.lastTransition)}
              compactTooltip={windowBehavior.compactTooltip}
              onSelectMode={pomodoro.selectMode}
              onToggleStartPause={pomodoro.toggleStartPause}
              onReset={pomodoro.reset}
              onSkip={pomodoro.skip}
              onEnterCompact={handleEnterCompact}
            />

            <SoundMixerCard
              mixer={soundMixer.mixer}
              isPlaying={soundMixer.isPlaying}
              statuses={soundMixer.statuses}
              onTogglePlayAll={() => void soundMixer.togglePlayAll()}
              onSetMasterVolume={soundMixer.setMasterVolume}
              onSetAutoPauseOnBreak={soundMixer.setAutoPauseOnBreak}
              onToggleChannel={(id) => void soundMixer.toggleChannel(id)}
              onSetChannelVolume={soundMixer.setChannelVolume}
              onApplyPreset={(preset) => void soundMixer.applyPreset(preset)}
            />
          </main>

          {toast && (
            <div className="completion-toast" role="status" aria-live="polite">
              <BellRing size={15} color="var(--accent)" />
              <span>
                {toast.title} — {toast.body}
              </span>
            </div>
          )}

          <SettingsModal
            open={settingsOpen}
            settings={pomodoro.settings}
            windowBehavior={windowBehavior}
            windowProfileMode={windowProfileMode}
            onWindowProfileModeChange={handleWindowProfileModeChange}
            onSave={pomodoro.updateSettings}
            onClose={() => setSettingsOpen(false)}
          />
        </>
      )}
    </div>
  );
}
