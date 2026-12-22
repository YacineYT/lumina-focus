import { Minus, Pin, PinOff, Settings, Square, X } from 'lucide-react';
import type { ResolvedWindowBehavior } from '../core/desktopProfile';
import {
  closeWindow,
  minimizeWindow,
  startWindowDrag,
  toggleMaximizeWindow,
} from '../platform/desktop';
import { CompactOverlayIcon } from './CompactIcons';

interface TitleBarProps {
  alwaysOnTop: boolean;
  windowBehavior: ResolvedWindowBehavior;
  onToggleAlwaysOnTop: () => void;
  onEnterCompact: () => void;
  onOpenSettings: () => void;
}

export function TitleBar({
  alwaysOnTop,
  windowBehavior,
  onToggleAlwaysOnTop,
  onEnterCompact,
  onOpenSettings,
}: TitleBarProps) {
  const handleMouseDown = (event: React.MouseEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    if ((event.target as HTMLElement).closest('button')) return;
    void startWindowDrag();
  };

  return (
    <header
      className="titlebar"
      data-tauri-drag-region
      onMouseDown={handleMouseDown}
      onDoubleClick={(e) => {
        if (!windowBehavior.allowDoubleClickMaximize) return;
        if ((e.target as HTMLElement).closest('button')) return;
        void toggleMaximizeWindow();
      }}
    >
      <div className="titlebar-brand" data-tauri-drag-region>
        <div className="brand-mark" aria-hidden="true">
          <div className="brand-dot" />
        </div>
        <span>Lumina Focus</span>
      </div>

      <div className="titlebar-actions">
        <button
          type="button"
          className="icon-btn"
          onClick={onEnterCompact}
          title={windowBehavior.compactTooltip}
          aria-label="Switch to mini timer view"
        >
          <CompactOverlayIcon size={15} />
        </button>

        {windowBehavior.supportsAlwaysOnTop ? (
          <button
            type="button"
            className={`icon-btn ${alwaysOnTop ? 'active' : ''}`}
            onClick={onToggleAlwaysOnTop}
            title={alwaysOnTop ? 'Unpin window' : windowBehavior.pinTooltip}
            aria-label={alwaysOnTop ? 'Unpin window' : 'Pin window on top'}
            aria-pressed={alwaysOnTop}
          >
            {alwaysOnTop ? <Pin size={15} /> : <PinOff size={15} />}
          </button>
        ) : (
          <button
            type="button"
            className="icon-btn muted"
            disabled
            title={windowBehavior.pinTooltip}
            aria-label={windowBehavior.pinTooltip}
          >
            <PinOff size={15} />
          </button>
        )}

        <button
          type="button"
          className="icon-btn"
          onClick={onOpenSettings}
          title="Settings"
          aria-label="Open settings"
        >
          <Settings size={15} />
        </button>

        <span className="titlebar-divider" aria-hidden="true" />

        {windowBehavior.allowMinimize && (
          <button
            type="button"
            className="icon-btn"
            onClick={() => void minimizeWindow()}
            title="Minimize"
            aria-label="Minimize window"
          >
            <Minus size={15} />
          </button>
        )}

        {windowBehavior.allowMaximize && (
          <button
            type="button"
            className="icon-btn"
            onClick={() => void toggleMaximizeWindow()}
            title="Maximize / Restore"
            aria-label="Toggle maximize window"
          >
            <Square size={12} />
          </button>
        )}

        <button
          type="button"
          className="icon-btn danger"
          onClick={() => void closeWindow()}
          title="Close"
          aria-label="Close window"
        >
          <X size={15} />
        </button>
      </div>
    </header>
  );
}
