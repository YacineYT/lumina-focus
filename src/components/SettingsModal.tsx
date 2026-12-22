import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { clampSettings, type TimerSettings } from '../core/timer';

interface SettingsModalProps {
  open: boolean;
  settings: TimerSettings;
  onSave: (settings: TimerSettings) => void;
  onClose: () => void;
}

export function SettingsModal({ open, settings, onSave, onClose }: SettingsModalProps) {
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
