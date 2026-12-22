import type { CSSProperties } from 'react';
import {
  CloudLightning,
  CloudRain,
  Droplets,
  Flame,
  LoaderCircle,
  Pause,
  Play,
  Volume2,
  VolumeX,
  Waves,
  Wind,
} from 'lucide-react';
import type { ChannelStatus } from '../audio/soundEngine';
import {
  SOUND_CHANNELS,
  SOUND_PRESETS,
  type SoundChannelId,
  type SoundPreset,
} from '../core/presets';
import type { PersistedMixerState } from '../storage/persistence';

const CHANNEL_ICONS: Record<SoundChannelId, typeof CloudRain> = {
  rain: CloudRain,
  'forest-wind': Wind,
  'ocean-waves': Waves,
  campfire: Flame,
  thunderstorm: CloudLightning,
  'flowing-river': Droplets,
};

interface SoundMixerCardProps {
  mixer: PersistedMixerState;
  isPlaying: boolean;
  statuses: Record<SoundChannelId, ChannelStatus>;
  onTogglePlayAll: () => void;
  onSetMasterVolume: (volume: number) => void;
  onSetAutoPauseOnBreak: (enabled: boolean) => void;
  onToggleChannel: (id: SoundChannelId) => void;
  onSetChannelVolume: (id: SoundChannelId, volume: number) => void;
  onApplyPreset: (preset: SoundPreset) => void;
}

function sliderStyle(value: number): CSSProperties {
  return { '--val': `${Math.round(value * 100)}%` } as CSSProperties;
}

function isPresetActive(mixer: PersistedMixerState, preset: SoundPreset): boolean {
  if (Object.keys(preset.levels).length === 0) return false;
  return SOUND_CHANNELS.every((ch) => {
    const expected = preset.levels[ch.id];
    const current = mixer.channels[ch.id];
    if (typeof expected === 'number') {
      return current.selected && Math.abs(current.volume - expected) < 0.015;
    }
    return !current.selected;
  });
}

export function SoundMixerCard({
  mixer,
  isPlaying,
  statuses,
  onTogglePlayAll,
  onSetMasterVolume,
  onSetAutoPauseOnBreak,
  onToggleChannel,
  onSetChannelVolume,
  onApplyPreset,
}: SoundMixerCardProps) {
  const activeCount = SOUND_CHANNELS.filter((ch) => mixer.channels[ch.id].selected).length;

  return (
    <section className="glass-card mixer-card" aria-label="Multi-nature sound mixer">
      <header className="mixer-header">
        <div className="mixer-title-row">
          <h2 className="mixer-title">
            Nature Sounds
            <span className="mixer-subtitle">
              {activeCount > 0 ? `${activeCount} active` : 'All off'}
            </span>
          </h2>

          <button
            type="button"
            className={`auto-pause-chip ${mixer.autoPauseOnBreak ? 'active' : ''}`}
            onClick={() => onSetAutoPauseOnBreak(!mixer.autoPauseOnBreak)}
            title="Automatically pause ambient sounds when a break starts"
            aria-pressed={mixer.autoPauseOnBreak}
          >
            Auto-pause on break
          </button>
        </div>

        <div className="master-row">
          <button
            type="button"
            className={`master-play-btn ${isPlaying ? 'playing' : ''}`}
            onClick={onTogglePlayAll}
            title={isPlaying ? 'Pause ambient sounds' : 'Play ambient sounds'}
            aria-label={isPlaying ? 'Pause ambient sounds' : 'Play ambient sounds'}
          >
            {isPlaying ? <Pause size={14} /> : <Play size={14} />}
          </button>

          {mixer.masterVolume === 0 || !isPlaying ? (
            <VolumeX size={15} color="rgba(226, 232, 245, 0.5)" aria-hidden="true" />
          ) : (
            <Volume2 size={15} color="rgba(226, 232, 245, 0.78)" aria-hidden="true" />
          )}

          <span className="master-label">Master</span>

          <input
            type="range"
            className="glass-slider"
            min={0}
            max={1}
            step={0.01}
            value={mixer.masterVolume}
            style={sliderStyle(mixer.masterVolume)}
            onChange={(e) => onSetMasterVolume(Number(e.target.value))}
            aria-label="Master volume"
          />

          <span className="master-pct">{Math.round(mixer.masterVolume * 100)}%</span>
        </div>
      </header>

      <div className="channels-list">
        {SOUND_CHANNELS.map((ch) => {
          const Icon = CHANNEL_ICONS[ch.id];
          const state = mixer.channels[ch.id];
          const status = statuses[ch.id];
          const pct = Math.round(state.volume * 100);

          return (
            <div
              key={ch.id}
              className={`channel-row ${state.selected ? 'active' : ''} ${
                status.error ? 'has-error' : ''
              }`}
            >
              <button
                type="button"
                className="channel-toggle"
                onClick={() => onToggleChannel(ch.id)}
                aria-label={`${state.selected ? 'Disable' : 'Enable'} ${ch.label}`}
                aria-pressed={state.selected}
              >
                {status.loading ? (
                  <LoaderCircle size={15} className="spin" />
                ) : (
                  <Icon size={15} />
                )}
              </button>

              <div className="channel-meta" onClick={() => onToggleChannel(ch.id)}>
                <span className="channel-name">{ch.label}</span>
                <span className={`channel-desc ${status.error ? 'error' : ''}`}>
                  {status.error ? status.error : ch.description}
                </span>
              </div>

              <input
                type="range"
                className={`glass-slider ${!state.selected ? 'dimmed' : ''}`}
                min={0}
                max={1}
                step={0.01}
                value={state.volume}
                style={sliderStyle(state.volume)}
                onChange={(e) => onSetChannelVolume(ch.id, Number(e.target.value))}
                aria-label={`${ch.label} volume`}
              />

              <span className="channel-pct">{pct}%</span>
            </div>
          );
        })}
      </div>

      <div className="presets-row" role="group" aria-label="Sound presets">
        {SOUND_PRESETS.map((preset) => {
          const isClear = preset.id === 'clear-all';
          const active = isPresetActive(mixer, preset);
          return (
            <button
              key={preset.id}
              type="button"
              className={`preset-btn ${active ? 'active' : ''} ${isClear ? 'clear' : ''}`}
              onClick={() => onApplyPreset(preset)}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
