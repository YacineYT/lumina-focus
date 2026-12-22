import { CHIME_SRC, SOUND_CHANNELS, type SoundChannelId } from '../core/presets';

const FADE_SECONDS = 0.1;

export interface AudioParamLike {
  value: number;
  cancelScheduledValues(startTime: number): void;
  setValueAtTime(value: number, startTime: number): void;
  linearRampToValueAtTime(value: number, endTime: number): void;
}

export interface GainNodeLike {
  gain: AudioParamLike;
  connect(destination: unknown): void;
  disconnect(): void;
}

export interface BufferSourceLike {
  loop: boolean;
  buffer: AudioBuffer | null;
  connect(destination: unknown): void;
  start(when?: number): void;
  stop(when?: number): void;
  disconnect(): void;
}

export interface AudioContextLike {
  currentTime: number;
  state: string;
  destination: unknown;
  resume(): Promise<void>;
  close(): Promise<void>;
  createGain(): GainNodeLike;
  createBufferSource(): BufferSourceLike;
  decodeAudioData(audioData: ArrayBuffer): Promise<AudioBuffer>;
}

export interface ChannelStatus {
  loading: boolean;
  error: string | null;
}

interface ChannelRecord {
  src: string;
  buffer: AudioBuffer | null;
  source: BufferSourceLike | null;
  gain: GainNodeLike | null;
  volume: number;
  active: boolean;
  loading: boolean;
  error: string | null;
}

export interface SoundEngineOptions {
  createContext?: () => AudioContextLike;
  fetchFn?: typeof fetch;
}

export class SoundEngine {
  private ctx: AudioContextLike | null = null;
  private masterGain: GainNodeLike | null = null;
  private masterVolume = 0.75;
  private paused = true;
  private chimeBuffer: AudioBuffer | null = null;
  private readonly channels = new Map<SoundChannelId, ChannelRecord>();
  private readonly createContext: () => AudioContextLike;
  private readonly fetchFn: typeof fetch;
  private readonly onStatusChange?: (statuses: Record<SoundChannelId, ChannelStatus>) => void;

  constructor(
    options: SoundEngineOptions & {
      onStatusChange?: (statuses: Record<SoundChannelId, ChannelStatus>) => void;
    } = {},
  ) {
    this.createContext =
      options.createContext ??
      (() => {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        return new Ctx() as unknown as AudioContextLike;
      });
    this.fetchFn = options.fetchFn ?? fetch.bind(globalThis);
    this.onStatusChange = options.onStatusChange;

    for (const def of SOUND_CHANNELS) {
      this.channels.set(def.id, {
        src: def.src,
        buffer: null,
        source: null,
        gain: null,
        volume: def.defaultVolume,
        active: false,
        loading: false,
        error: null,
      });
    }
  }

  private ensureContext(): AudioContextLike {
    if (!this.ctx) {
      this.ctx = this.createContext();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.paused ? 0 : this.masterVolume;
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private async resumeContext(): Promise<AudioContextLike> {
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    return ctx;
  }

  private ramp(param: AudioParamLike, target: number, ctx: AudioContextLike): void {
    const now = ctx.currentTime;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(target, now + FADE_SECONDS);
    param.value = target;
  }

  private emitStatuses(): void {
    if (!this.onStatusChange) return;
    const snapshot = {} as Record<SoundChannelId, ChannelStatus>;
    for (const [id, rec] of this.channels.entries()) {
      snapshot[id] = { loading: rec.loading, error: rec.error };
    }
    this.onStatusChange(snapshot);
  }

  public getChannelStatus(id: SoundChannelId): ChannelStatus {
    const rec = this.channels.get(id);
    if (!rec) return { loading: false, error: 'Unknown channel' };
    return { loading: rec.loading, error: rec.error };
  }

  public setMasterVolume(volume: number): void {
    this.masterVolume = Math.min(1, Math.max(0, volume));
    if (this.ctx && this.masterGain && !this.paused) {
      this.ramp(this.masterGain.gain, this.masterVolume, this.ctx);
    }
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (this.ctx && this.masterGain) {
      this.ramp(this.masterGain.gain, paused ? 0 : this.masterVolume, this.ctx);
    }
  }

  public setChannelVolume(id: SoundChannelId, volume: number): void {
    const rec = this.channels.get(id);
    if (!rec) return;
    rec.volume = Math.min(1, Math.max(0, volume));
    if (this.ctx && rec.gain && rec.active) {
      this.ramp(rec.gain.gain, rec.volume, this.ctx);
    }
  }

  private async loadBuffer(src: string, ctx: AudioContextLike): Promise<AudioBuffer> {
    const response = await this.fetchFn(src);
    if (!response.ok) {
      throw new Error(`Failed to load sound (${response.status})`);
    }
    const arrayBuffer = await response.arrayBuffer();
    return ctx.decodeAudioData(arrayBuffer);
  }

  public async setChannelActive(id: SoundChannelId, active: boolean, volume: number): Promise<void> {
    const rec = this.channels.get(id);
    if (!rec) return;
    rec.volume = Math.min(1, Math.max(0, volume));
    rec.active = active;

    if (!active) {
      if (this.ctx && rec.gain) {
        this.ramp(rec.gain.gain, 0, this.ctx);
      }
      return;
    }

    const ctx = await this.resumeContext();
    if (!rec.buffer) {
      rec.loading = true;
      rec.error = null;
      this.emitStatuses();
      try {
        rec.buffer = await this.loadBuffer(rec.src, ctx);
        rec.loading = false;
        this.emitStatuses();
      } catch (err) {
        rec.loading = false;
        rec.active = false;
        rec.error = err instanceof Error ? err.message : 'Unable to load audio';
        this.emitStatuses();
        return;
      }
    }

    if (!rec.active) return;

    if (!rec.gain) {
      rec.gain = ctx.createGain();
      rec.gain.gain.value = 0;
      rec.gain.connect(this.masterGain!);
    }

    if (!rec.source) {
      const source = ctx.createBufferSource();
      source.buffer = rec.buffer;
      source.loop = true;
      source.connect(rec.gain);
      source.start(0);
      rec.source = source;
    }

    this.ramp(rec.gain.gain, rec.volume, ctx);
  }

  public async playChime(volume = 0.7): Promise<void> {
    try {
      const ctx = await this.resumeContext();
      if (!this.chimeBuffer) {
        this.chimeBuffer = await this.loadBuffer(CHIME_SRC, ctx);
      }
      const source = ctx.createBufferSource();
      source.buffer = this.chimeBuffer;
      source.loop = false;
      const chimeGain = ctx.createGain();
      chimeGain.gain.value = Math.min(1, Math.max(0, volume));
      source.connect(chimeGain);
      chimeGain.connect(ctx.destination);
      source.start(0);
    } catch {
      // Non-fatal: UI pulse still communicates phase completion
    }
  }

  public dispose(): void {
    for (const rec of this.channels.values()) {
      try {
        rec.source?.stop();
        rec.source?.disconnect();
        rec.gain?.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
      rec.source = null;
      rec.gain = null;
    }
    void this.ctx?.close();
    this.ctx = null;
    this.masterGain = null;
  }
}
