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

  const timerRef = useRef(timer);
  timerRef.current = timer;

  const onPhaseCompleteRef = useRef(onPhaseComplete);
  onPhaseCompleteRef.current = onPhaseComplete;

  const commitTimer = useCallback((next: TimerState) => {
    timerRef.current = next;
    setTimer(next);
  }, []);

  useEffect(() => {
    if (timer.status !== 'running') return;

    const id = window.setInterval(() => {
      const res = tickTimer(timerRef.current, settingsRef.current, Date.now());
      commitTimer(res.state);
      if (res.completed) {
        setLastTransition(res.completed);
        onPhaseCompleteRef.current?.(res.completed);
      }
    }, 250);

    return () => window.clearInterval(id);
  }, [timer.status, commitTimer]);

  useEffect(() => {
    if (!lastTransition) return;
    const timeout = window.setTimeout(() => setLastTransition(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [lastTransition]);

  const toggleStartPause = useCallback(() => {
    const prev = timerRef.current;
    const next =
      prev.status === 'running' ? pauseTimer(prev, Date.now()) : startTimer(prev, Date.now());
    commitTimer(next);
  }, [commitTimer]);

  const reset = useCallback(() => {
    commitTimer(resetTimer(timerRef.current, settingsRef.current));
  }, [commitTimer]);

  const selectMode = useCallback(
    (mode: TimerMode) => {
      commitTimer(switchMode(timerRef.current, mode, settingsRef.current, Date.now()));
    },
    [commitTimer],
  );

  const skip = useCallback(() => {
    const res = skipPhase(timerRef.current, settingsRef.current, Date.now());
    commitTimer(res.state);
    if (res.completed) {
      setLastTransition(res.completed);
      onPhaseCompleteRef.current?.(res.completed);
    }
  }, [commitTimer]);

  const updateSettings = useCallback(
    (next: TimerSettings) => {
      const clamped = clampSettings(next);
      settingsRef.current = clamped;
      setSettings(clamped);
      commitTimer(applySettings(timerRef.current, clamped));
      onSettingsChange?.(clamped);
    },
    [commitTimer, onSettingsChange],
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
