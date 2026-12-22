import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import { formatTime, type TimerMode, type TimerSettings, type TimerState } from '../core/timer';
import { CompactOverlayIcon } from './CompactIcons';

const MODES: Array<{ id: TimerMode; label: string; caption: string }> = [
  { id: 'focus', label: 'Focus', caption: 'Deep Work' },
  { id: 'shortBreak', label: 'Short Break', caption: 'Recharge' },
  { id: 'longBreak', label: 'Long Break', caption: 'Rest & Reset' },
];

const RING_SIZE = 224;
const RING_RADIUS = 100;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

interface TimerCardProps {
  timer: TimerState;
  settings: TimerSettings;
  justCompleted: boolean;
  compactTooltip?: string;
  onSelectMode: (mode: TimerMode) => void;
  onToggleStartPause: () => void;
  onReset: () => void;
  onSkip: () => void;
  onEnterCompact: () => void;
}

export function TimerCard({
  timer,
  settings,
  justCompleted,
  compactTooltip = 'Mini timer view (Keep on top)',
  onSelectMode,
  onToggleStartPause,
  onReset,
  onSkip,
  onEnterCompact,
}: TimerCardProps) {
  const progress =
    timer.durationMs > 0 ? Math.min(1, Math.max(0, timer.remainingMs / timer.durationMs)) : 0;
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress);
  const currentMeta = MODES.find((m) => m.id === timer.mode) ?? MODES[0];

  const isRunning = timer.status === 'running';
  const totalCycles = settings.cyclesBeforeLongBreak;

  return (
    <section
      className={`glass-card timer-card ${justCompleted ? 'pulse' : ''}`}
      aria-label="Pomodoro timer"
    >
      <button
        type="button"
        className="icon-btn timer-compact-btn"
        onClick={onEnterCompact}
        title={compactTooltip}
        aria-label="Switch to mini timer view"
      >
        <CompactOverlayIcon size={15} />
      </button>

      <div className="mode-switcher" role="tablist" aria-label="Timer modes">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={timer.mode === m.id}
            className={`mode-pill ${timer.mode === m.id ? 'active' : ''}`}
            onClick={() => onSelectMode(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="ring-stage">
        <svg
          className="progress-ring"
          viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
          aria-hidden="true"
        >
          <circle
            className="ring-track"
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RING_RADIUS}
          />
          <circle
            className="ring-progress"
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RING_RADIUS}
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>

        <div className="ring-center">
          <div className="countdown" aria-live="polite">
            {formatTime(timer.remainingMs)}
          </div>
          <div className="mode-caption">{currentMeta.caption}</div>
        </div>
      </div>

      <div className="cycle-row">
        <div className="cycle-dots" aria-hidden="true">
          {Array.from({ length: totalCycles }, (_, index) => {
            const cycleNum = index + 1;
            const isDone = cycleNum <= timer.completedFocusCycles;
            const isCurrent = timer.mode === 'focus' && cycleNum === timer.currentCycle && !isDone;
            return (
              <span
                key={cycleNum}
                className={`cycle-dot ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`}
              />
            );
          })}
        </div>
        <div className="cycle-label">
          Cycle {timer.currentCycle} of {totalCycles}
        </div>
      </div>

      <div className="timer-controls">
        <button
          type="button"
          className="circle-btn"
          onClick={onReset}
          title="Reset timer"
          aria-label="Reset timer"
        >
          <RotateCcw size={17} />
        </button>

        <button
          type="button"
          className="primary-btn"
          onClick={onToggleStartPause}
          aria-label={isRunning ? 'Pause timer' : 'Start timer'}
        >
          {isRunning ? <Pause size={17} /> : <Play size={17} />}
          <span>{isRunning ? 'Pause' : timer.status === 'paused' ? 'Resume' : 'Start'}</span>
        </button>

        <button
          type="button"
          className="circle-btn"
          onClick={onSkip}
          title="Skip to next phase"
          aria-label="Skip to next phase"
        >
          <SkipForward size={17} />
        </button>
      </div>

      <div className="shortcut-hint">
        Press <kbd>Space</kbd> to {isRunning ? 'pause' : 'start'}
      </div>
    </section>
  );
}
