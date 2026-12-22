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

  it('returns the exact state when clicking the already-active mode tab', () => {
    const running = startTimer(createInitialState(DEFAULT_SETTINGS), 1_000);
    const same = switchMode(running, 'focus', DEFAULT_SETTINGS, 6_000);
    expect(same).toBe(running);
    expect(same.status).toBe('running');
    expect(same.targetEndMs).toBe(1_000 + 25 * 60_000);
  });

  it('preserves independent remaining time when switching between modes', () => {
    const settings = DEFAULT_SETTINGS;
    // Start focus and let 5 minutes elapse (20:00 remaining)
    const focusRunning = startTimer(createInitialState(settings), 0);
    const toShortBreak = switchMode(focusRunning, 'shortBreak', settings, 5 * 60_000);
    expect(toShortBreak.mode).toBe('shortBreak');
    expect(toShortBreak.status).toBe('idle');
    expect(toShortBreak.remainingMs).toBe(5 * 60_000);

    // Start short break and let 90 seconds elapse (03:30 remaining)
    const shortRunning = startTimer(toShortBreak, 10 * 60_000);
    const toLongBreak = switchMode(shortRunning, 'longBreak', settings, 10 * 60_000 + 90_000);
    expect(toLongBreak.mode).toBe('longBreak');
    expect(toLongBreak.status).toBe('idle');
    expect(toLongBreak.remainingMs).toBe(15 * 60_000);

    // Switch back to focus -> restored paused at 20:00
    const backToFocus = switchMode(toLongBreak, 'focus', settings, 12 * 60_000);
    expect(backToFocus.mode).toBe('focus');
    expect(backToFocus.status).toBe('paused');
    expect(backToFocus.remainingMs).toBe(20 * 60_000);
    expect(backToFocus.targetEndMs).toBeNull();

    // Switch back to short break -> restored paused at 03:30
    const backToShort = switchMode(backToFocus, 'shortBreak', settings, 13 * 60_000);
    expect(backToShort.mode).toBe('shortBreak');
    expect(backToShort.status).toBe('paused');
    expect(backToShort.remainingMs).toBe(3.5 * 60_000);
  });

  it('resetTimer clears only the current mode saved remainder', () => {
    const settings = DEFAULT_SETTINGS;
    const focusRunning = startTimer(createInitialState(settings), 0);
    const inShort = switchMode(focusRunning, 'shortBreak', settings, 5 * 60_000);
    const shortRunning = startTimer(inShort, 10 * 60_000);
    const shortPaused = pauseTimer(shortRunning, 10 * 60_000 + 60_000);

    const resetShort = resetTimer(shortPaused, settings);
    expect(resetShort.remainingMs).toBe(5 * 60_000);
    expect(resetShort.status).toBe('idle');

    // Focus remainder should still be preserved at 20:00
    const backToFocus = switchMode(resetShort, 'focus', settings, 12 * 60_000);
    expect(backToFocus.status).toBe('paused');
    expect(backToFocus.remainingMs).toBe(20 * 60_000);
  });

  it('clears saved remainders for completed and next modes on phase advance', () => {
    const settings = DEFAULT_SETTINGS;
    const focusRunning = startTimer(createInitialState(settings), 0);
    const inShort = switchMode(focusRunning, 'shortBreak', settings, 5 * 60_000);
    const shortRunning = startTimer(inShort, 6 * 60_000);
    const backToFocus = switchMode(shortRunning, 'focus', settings, 7 * 60_000);

    const skipped = skipPhase(backToFocus, settings, 8 * 60_000);
    expect(skipped.state.mode).toBe('shortBreak');
    expect(skipped.state.status).toBe('idle');
    expect(skipped.state.remainingMs).toBe(5 * 60_000);

    // Switching back to focus should start fresh at 25:00
    const freshFocus = switchMode(skipped.state, 'focus', settings, 9 * 60_000);
    expect(freshFocus.status).toBe('idle');
    expect(freshFocus.remainingMs).toBe(25 * 60_000);
  });

  it('drops saved remainders that are no longer valid after duration settings change', () => {
    const focusRunning = startTimer(createInitialState(DEFAULT_SETTINGS), 0);
    // 20:00 remaining in focus
    const inShort = switchMode(focusRunning, 'shortBreak', DEFAULT_SETTINGS, 5 * 60_000);
    // Shrink focus duration to 15 min (< 20:00 saved)
    const updatedSettings = { ...DEFAULT_SETTINGS, focusMinutes: 15 };
    const afterSettings = applySettings(inShort, updatedSettings);
    const backToFocus = switchMode(afterSettings, 'focus', updatedSettings, 6 * 60_000);
    expect(backToFocus.status).toBe('idle');
    expect(backToFocus.remainingMs).toBe(15 * 60_000);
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
