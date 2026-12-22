import { Pause, Pin, PinOff, Play, RotateCcw, SkipForward, Volume2, VolumeX, X } from 'lucide-react';
import type { ResolvedWindowBehavior } from '../core/desktopProfile';
import { formatTime, type TimerMode, type TimerSettings, type TimerState } from '../core/timer';
import { closeWindow, startWindowDrag } from '../platform/desktop';
import { ExpandOverlayIcon } from './CompactIcons';

const MODE_ORDER: TimerMode[] = ['focus', 'shortBreak', 'longBreak'];
const MODE_SHORT_LABEL: Record<TimerMode, string> = {
  focus: 'Focus',
  shortBreak: 'Short',
  longBreak: 'Long',
};

const RING_SIZE = 200;
const RING_RADIUS = 88;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

interface MiniTimerViewProps {
  timer: TimerState;
  settings: TimerSettings;
  justCompleted: boolean;
  alwaysOnTop: boolean;
  windowBehavior: ResolvedWindowBehavior;
  hasActiveSounds: boolean;
  isSoundPlaying: boolean;
  onToggleAlwaysOnTop: () => void;
  onExitCompact: () => void;
  onSelectMode: (mode: TimerMode) => void;
  onToggleStartPause: () => void;
  onReset: () => void;
  onSkip: () => void;
  onToggleSound: () => void;
}

export function MiniTimerView({
  timer,
  settings,
  justCompleted,
  alwaysOnTop,
  windowBehavior,
  hasActiveSounds,
  isSoundPlaying,
  onToggleAlwaysOnTop,
  onExitCompact,
  onSelectMode,
  onToggleStartPause,
  onReset,
  onSkip,
  onToggleSound,
}: MiniTimerViewProps) {
  const progress =
    timer.durationMs > 0 ? Math.min(1, Math.max(0, timer.remainingMs / timer.durationMs)) : 0;
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress);
  const isRunning = timer.status === 'running';

  const handleDragStart = (event: React.MouseEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    if ((event.target as HTMLElement).closest('button')) return;
    void startWindowDrag();
  };

  const handleCycleMode = () => {
    const idx = MODE_ORDER.indexOf(timer.mode);
    onSelectMode(MODE_ORDER[(idx + 1) % MODE_ORDER.length]);
  };

  return (
    <div
      className={`mini-shell ${justCompleted ? 'pulse' : ''}`}
      data-tauri-drag-region
      onMouseDown={handleDragStart}
      aria-label="Mini timer view"
    >
      <header className="mini-header" data-tauri-drag-region>
        <div className="mini-header-left">
          <button
            type="button"
            className="mini-mode-chip"
            onClick={handleCycleMode}
            title="Switch timer mode"
            aria-label={`Current mode ${MODE_SHORT_LABEL[timer.mode]}, click to switch`}
          >
            <span className="mini-mode-dot" aria-hidden="true" />
            <span>{MODE_SHORT_LABEL[timer.mode]}</span>
          </button>

          {hasActiveSounds && (
            <button
              type="button"
              className={`mini-icon-btn ${isSoundPlaying ? 'sound-on' : ''}`}
              onClick={onToggleSound}
              title={isSoundPlaying ? 'Mute ambient sounds' : 'Resume ambient sounds'}
              aria-label={isSoundPlaying ? 'Mute ambient sounds' : 'Resume ambient sounds'}
            >
              {isSoundPlaying ? <Volume2 size={13} /> : <VolumeX size={13} />}
            </button>
          )}
        </div>

        <div className="mini-header-right">
          {windowBehavior.supportsAlwaysOnTop ? (
            <button
              type="button"
              className={`mini-icon-btn ${alwaysOnTop ? 'active' : ''}`}
              onClick={onToggleAlwaysOnTop}
              title={alwaysOnTop ? 'Unpin window' : windowBehavior.pinTooltip}
              aria-label={alwaysOnTop ? 'Unpin window' : 'Pin window on top'}
              aria-pressed={alwaysOnTop}
            >
              {alwaysOnTop ? <Pin size={13} /> : <PinOff size={13} />}
            </button>
          ) : (
            <button
              type="button"
              className="mini-icon-btn muted"
              disabled
              title={windowBehavior.pinTooltip}
              aria-label={windowBehavior.pinTooltip}
            >
              <PinOff size={13} />
            </button>
          )}

          <button
            type="button"
            className="mini-icon-btn"
            onClick={onExitCompact}
            title="Return to full view"
            aria-label="Return to full view"
          >
            <ExpandOverlayIcon size={14} />
          </button>

          <button
            type="button"
            className="mini-icon-btn danger"
            onClick={() => void closeWindow()}
            title="Close"
            aria-label="Close window"
          >
            <X size={13} />
          </button>
        </div>
      </header>

      <div className="mini-ring-stage" data-tauri-drag-region>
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

        <div className="mini-ring-center" data-tauri-drag-region>
          <div className="mini-countdown" aria-live="polite">
            {formatTime(timer.remainingMs)}
          </div>
          <div className="mini-cycle">
            Cycle {timer.currentCycle} / {settings.cyclesBeforeLongBreak}
          </div>
        </div>
      </div>

      <div className="mini-controls">
        <button
          type="button"
          className="mini-circle-btn"
          onClick={onReset}
          title="Reset timer"
          aria-label="Reset timer"
        >
          <RotateCcw size={14} />
        </button>

        <button
          type="button"
          className="mini-play-btn"
          onClick={onToggleStartPause}
          title={isRunning ? 'Pause timer' : 'Start timer'}
          aria-label={isRunning ? 'Pause timer' : 'Start timer'}
        >
          {isRunning ? <Pause size={16} /> : <Play size={16} />}
        </button>

        <button
          type="button"
          className="mini-circle-btn"
          onClick={onSkip}
          title="Skip to next phase"
          aria-label="Skip to next phase"
        >
          <SkipForward size={14} />
        </button>
      </div>
    </div>
  );
}
