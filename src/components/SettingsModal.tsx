import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { ResolvedWindowBehavior, WindowProfileMode } from '../core/desktopProfile';
import { clampSettings, type TimerSettings } from '../core/timer';

interface SettingsModalProps {
  open: boolean;
  settings: TimerSettings;
  windowBehavior: ResolvedWindowBehavior;
  windowProfileMode: WindowProfileMode;
  onWindowProfileModeChange: (mode: WindowProfileMode) => void;
  onSave: (settings: TimerSettings) => void;
  onClose: () => void;
}

export function SettingsModal({
  open,
  settings,
  windowBehavior,
  windowProfileMode,
  onWindowProfileModeChange,
  onSave,
  onClose,
}: SettingsModalProps) {
  const [draft, setDraft] = useState<TimerSettings>(settings);

  useEffect(() => {
    if (open) {
      setDraft(settings);
    }
  }, [open, settings]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const updateNumber = (key: keyof TimerSettings, raw: string) => {
    const parsed = Number(raw);
    setDraft((prev) => ({
      ...prev,
      [key]: raw === '' ? Number.NaN : parsed,
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(clampSettings(draft));
    onClose();
  };

  const numberValue = (val: number) => (Number.isFinite(val) ? val : '');

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form className="modal-card" onSubmit={handleSave}>
        <div className="modal-header">
          <h2 id="settings-title" className="modal-title">
            Timer Settings
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close settings"
          >
            <X size={16} />
          </button>
        </div>

        <div className="settings-grid">
          <label className="field-label">
            Focus (minutes)
            <input
              type="number"
              className="number-input"
              min={1}
              max={180}
              value={numberValue(draft.focusMinutes)}
              onChange={(e) => updateNumber('focusMinutes', e.target.value)}
            />
          </label>

          <label className="field-label">
            Short Break (minutes)
            <input
              type="number"
              className="number-input"
              min={1}
              max={60}
              value={numberValue(draft.shortBreakMinutes)}
              onChange={(e) => updateNumber('shortBreakMinutes', e.target.value)}
            />
          </label>

          <label className="field-label">
            Long Break (minutes)
            <input
              type="number"
              className="number-input"
              min={1}
              max={60}
              value={numberValue(draft.longBreakMinutes)}
              onChange={(e) => updateNumber('longBreakMinutes', e.target.value)}
            />
          </label>

          <label className="field-label">
            Cycles before Long Break
            <input
              type="number"
              className="number-input"
              min={1}
              max={12}
              value={numberValue(draft.cyclesBeforeLongBreak)}
              onChange={(e) => updateNumber('cyclesBeforeLongBreak', e.target.value)}
            />
          </label>
        </div>

        <div className="toggle-list">
          <div
            className="toggle-row"
            onClick={() => setDraft((prev) => ({ ...prev, autoStartNext: !prev.autoStartNext }))}
          >
            <span>Auto-start next session</span>
            <button
              type="button"
              role="switch"
              aria-checked={draft.autoStartNext}
              className={`toggle-switch ${draft.autoStartNext ? 'on' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                setDraft((prev) => ({ ...prev, autoStartNext: !prev.autoStartNext }));
              }}
            >
              <span className="toggle-thumb" />
            </button>
          </div>

          <div
            className="toggle-row"
            onClick={() => setDraft((prev) => ({ ...prev, chimeEnabled: !prev.chimeEnabled }))}
          >
            <span>Session-end chime sound</span>
            <button
              type="button"
              role="switch"
              aria-checked={draft.chimeEnabled}
              className={`toggle-switch ${draft.chimeEnabled ? 'on' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                setDraft((prev) => ({ ...prev, chimeEnabled: !prev.chimeEnabled }));
              }}
            >
              <span className="toggle-thumb" />
            </button>
          </div>

          <div
            className="toggle-row"
            onClick={() =>
              setDraft((prev) => ({ ...prev, notificationsEnabled: !prev.notificationsEnabled }))
            }
          >
            <span>Desktop notification</span>
            <button
              type="button"
              role="switch"
              aria-checked={draft.notificationsEnabled}
              className={`toggle-switch ${draft.notificationsEnabled ? 'on' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                setDraft((prev) => ({
                  ...prev,
                  notificationsEnabled: !prev.notificationsEnabled,
                }));
              }}
            >
              <span className="toggle-thumb" />
            </button>
          </div>
        </div>

        {windowBehavior.isLinux && (
          <div className="linux-profile-section">
            <div className="linux-profile-header">
              <span>Linux Window Behavior</span>
              <span className="linux-profile-badge">{windowBehavior.summaryLabel}</span>
            </div>
            <div
              className="linux-profile-segmented"
              role="radiogroup"
              aria-label="Linux window behavior profile"
            >
              {(
                [
                  { id: 'auto', label: `Auto (${windowBehavior.detectedProfile})` },
                  { id: 'tiling', label: 'Tiling' },
                  { id: 'floating', label: 'Floating' },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={windowProfileMode === option.id}
                  className={`linux-profile-btn ${windowProfileMode === option.id ? 'active' : ''}`}
                  onClick={() => onWindowProfileModeChange(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <p className="linux-profile-hint">
              {windowBehavior.effectiveProfile === 'tiling'
                ? 'Hides minimize/maximize controls and keeps your compositor tile size when switching to Mini view (ideal for Niri, Umbriel, Hyprland, Sway).'
                : 'Shows minimize/maximize controls and resizes between Full and Mini views automatically (ideal for KDE, GNOME, COSMIC).'}
              {windowBehavior.isWayland
                ? ' On Wayland, Always-on-Top is managed by your compositor rules or keybinds.'
                : ''}
            </p>
          </div>
        )}

        <div className="modal-footer">
          <button type="button" className="ghost-btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary-btn modal-save-btn">
            Save
          </button>
        </div>
      </form>
    </div>
  );
}
