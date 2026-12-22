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
