import { useCallback, useEffect, useRef, useState } from 'react';
import { BellRing } from 'lucide-react';
import { SettingsModal } from './components/SettingsModal';
import { SoundMixerCard } from './components/SoundMixerCard';
import { TimerCard } from './components/TimerCard';
import { TitleBar } from './components/TitleBar';
import type { PhaseTransition, TimerMode, TimerSettings } from './core/timer';
import { usePomodoro } from './hooks/usePomodoro';
import { useSoundMixer } from './hooks/useSoundMixer';
import { notifyPhaseComplete, setAlwaysOnTop } from './platform/desktop';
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
    setAlwaysOnTopState((prev) => {
      const next = !prev;
      void setAlwaysOnTop(next);
      return next;
    });
  }, []);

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
    <div className="app-shell" data-mode={pomodoro.timer.mode}>
      <div className="ambient-layer" aria-hidden="true">
        <div className="ambient-orb ambient-orb-1" />
        <div className="ambient-orb ambient-orb-2" />
        <div className="ambient-orb ambient-orb-3" />
      </div>

      <TitleBar
        alwaysOnTop={alwaysOnTop}
        onToggleAlwaysOnTop={handleToggleAlwaysOnTop}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="dashboard">
        <TimerCard
          timer={pomodoro.timer}
          settings={pomodoro.settings}
          justCompleted={Boolean(pomodoro.lastTransition)}
          onSelectMode={pomodoro.selectMode}
          onToggleStartPause={pomodoro.toggleStartPause}
          onReset={pomodoro.reset}
          onSkip={pomodoro.skip}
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
        onSave={pomodoro.updateSettings}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
