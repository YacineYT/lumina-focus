import { useCallback, useEffect, useRef, useState } from 'react';
import { SoundEngine, type ChannelStatus } from '../audio/soundEngine';
import { SOUND_CHANNELS, type SoundChannelId, type SoundPreset } from '../core/presets';
import type { PersistedMixerState } from '../storage/persistence';

function createInitialStatuses(): Record<SoundChannelId, ChannelStatus> {
  const out = {} as Record<SoundChannelId, ChannelStatus>;
  for (const ch of SOUND_CHANNELS) {
    out[ch.id] = { loading: false, error: null };
  }
  return out;
}

export function useSoundMixer(
  initialMixer: PersistedMixerState,
  onMixerChange?: (mixer: PersistedMixerState) => void,
) {
  const [mixer, setMixer] = useState<PersistedMixerState>(initialMixer);
  const [isPlaying, setIsPlaying] = useState(false);
  const [statuses, setStatuses] = useState<Record<SoundChannelId, ChannelStatus>>(
    createInitialStatuses,
  );

  const engineRef = useRef<SoundEngine | null>(null);
  const mixerRef = useRef(mixer);
  mixerRef.current = mixer;

  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  useEffect(() => {
    const engine = new SoundEngine({
      onStatusChange: (next) => setStatuses(next),
    });
    engine.setMasterVolume(initialMixer.masterVolume);
    engine.setPaused(true);
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const syncChange = useCallback(
    (next: PersistedMixerState) => {
      mixerRef.current = next;
      setMixer(next);
      onMixerChange?.(next);
    },
    [onMixerChange],
  );

  const startSelectedChannels = useCallback(async (state: PersistedMixerState) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setMasterVolume(state.masterVolume);
    engine.setPaused(false);
    await Promise.all(
      SOUND_CHANNELS.map((ch) => {
        const entry = state.channels[ch.id];
        return engine.setChannelActive(ch.id, entry.selected, entry.volume);
      }),
    );
  }, []);

  const togglePlayAll = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (isPlayingRef.current) {
      isPlayingRef.current = false;
      setIsPlaying(false);
      engine.setPaused(true);
      return;
    }

    let state = mixerRef.current;
    const anySelected = SOUND_CHANNELS.some((ch) => state.channels[ch.id].selected);
    if (!anySelected) {
      state = {
        ...state,
        channels: {
          ...state.channels,
          rain: { ...state.channels.rain, selected: true },
        },
      };
      syncChange(state);
    }

    isPlayingRef.current = true;
    setIsPlaying(true);
    await startSelectedChannels(state);
  }, [startSelectedChannels, syncChange]);

  const pauseForBreak = useCallback(() => {
    if (!mixerRef.current.autoPauseOnBreak) return;
    isPlayingRef.current = false;
    setIsPlaying(false);
    engineRef.current?.setPaused(true);
  }, []);

  const setMasterVolume = useCallback(
    (volume: number) => {
      const clamped = Math.min(1, Math.max(0, volume));
      engineRef.current?.setMasterVolume(clamped);
      syncChange({ ...mixerRef.current, masterVolume: clamped });
    },
    [syncChange],
  );

  const setAutoPauseOnBreak = useCallback(
    (enabled: boolean) => {
      syncChange({ ...mixerRef.current, autoPauseOnBreak: enabled });
    },
    [syncChange],
  );

  const toggleChannel = useCallback(
    async (id: SoundChannelId) => {
      const prev = mixerRef.current;
      const cur = prev.channels[id];
      const nextSelected = !cur.selected;
      const next: PersistedMixerState = {
        ...prev,
        channels: {
          ...prev.channels,
          [id]: { ...cur, selected: nextSelected },
        },
      };
      syncChange(next);

      const engine = engineRef.current;
      if (!engine) return;

      if (nextSelected && !isPlayingRef.current) {
        isPlayingRef.current = true;
        setIsPlaying(true);
        await startSelectedChannels(next);
        return;
      }

      await engine.setChannelActive(id, nextSelected, cur.volume);

      if (!nextSelected) {
        const stillAny = SOUND_CHANNELS.some((ch) => next.channels[ch.id].selected);
        if (!stillAny && isPlayingRef.current) {
          isPlayingRef.current = false;
          setIsPlaying(false);
          engine.setPaused(true);
        }
      }
    },
    [startSelectedChannels, syncChange],
  );

  const setChannelVolume = useCallback(
    (id: SoundChannelId, volume: number) => {
      const clamped = Math.min(1, Math.max(0, volume));
      const prev = mixerRef.current;
      const cur = prev.channels[id];
      engineRef.current?.setChannelVolume(id, clamped);
      syncChange({
        ...prev,
        channels: {
          ...prev.channels,
          [id]: { ...cur, volume: clamped },
        },
      });
    },
    [syncChange],
  );

  const applyPreset = useCallback(
    async (preset: SoundPreset) => {
      const prev = mixerRef.current;
      const nextChannels = { ...prev.channels };
      let hasAny = false;
      for (const ch of SOUND_CHANNELS) {
        const level = preset.levels[ch.id];
        if (typeof level === 'number') {
          nextChannels[ch.id] = { selected: true, volume: level };
          hasAny = true;
        } else {
          nextChannels[ch.id] = { ...prev.channels[ch.id], selected: false };
        }
      }
      const next: PersistedMixerState = { ...prev, channels: nextChannels };
      syncChange(next);

      const engine = engineRef.current;
      if (!engine) return;

      isPlayingRef.current = hasAny;
      setIsPlaying(hasAny);
      engine.setPaused(!hasAny);
      await Promise.all(
        SOUND_CHANNELS.map((ch) => {
          const entry = nextChannels[ch.id];
          return engine.setChannelActive(ch.id, entry.selected, entry.volume);
        }),
      );
    },
    [syncChange],
  );

  const playChime = useCallback(async () => {
    await engineRef.current?.playChime(0.75);
  }, []);

  return {
    mixer,
    isPlaying,
    statuses,
    togglePlayAll,
    pauseForBreak,
    setMasterVolume,
    setAutoPauseOnBreak,
    toggleChannel,
    setChannelVolume,
    applyPreset,
    playChime,
  };
}
