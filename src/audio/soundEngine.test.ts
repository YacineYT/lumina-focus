import { describe, expect, it, vi } from 'vitest';
import { SoundEngine, type AudioContextLike } from './soundEngine';

function createMockAudioContext() {
  const createdSources: Array<{
    loop: boolean;
    started: boolean;
    stopped: boolean;
    buffer: AudioBuffer | null;
    connect: ReturnType<typeof vi.fn>;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
  }> = [];

  const createdGains: Array<{
    gain: {
      value: number;
      cancelScheduledValues: ReturnType<typeof vi.fn>;
      setValueAtTime: ReturnType<typeof vi.fn>;
      linearRampToValueAtTime: ReturnType<typeof vi.fn>;
    };
    connect: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
  }> = [];

  const ctx: AudioContextLike = {
    currentTime: 0,
    state: 'suspended',
    destination: {},
    resume: vi.fn(async () => {
      (ctx as { state: string }).state = 'running';
    }),
    close: vi.fn(async () => {}),
    createGain: vi.fn(() => {
      const node = {
        gain: {
          value: 1,
          cancelScheduledValues: vi.fn(),
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
        disconnect: vi.fn(),
      };
      createdGains.push(node);
      return node;
    }),
    createBufferSource: vi.fn(() => {
      const src = {
        loop: false,
        started: false,
        stopped: false,
        buffer: null as AudioBuffer | null,
        connect: vi.fn(),
        start: vi.fn(() => {
          src.started = true;
        }),
        stop: vi.fn(() => {
          src.stopped = true;
        }),
        disconnect: vi.fn(),
      };
      createdSources.push(src);
      return src;
    }),
    decodeAudioData: vi.fn(async () => ({ duration: 10 }) as AudioBuffer),
  };

  return { ctx, createdSources, createdGains };
}

describe('SoundEngine', () => {
  it('lazily fetches and caches buffers once per channel', async () => {
    const { ctx, createdSources } = createMockAudioContext();
    const fetchMock = vi.fn(async () => ({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(8),
    }));

    const engine = new SoundEngine({
      createContext: () => ctx,
      fetchFn: fetchMock as unknown as typeof fetch,
    });

    await engine.setChannelActive('rain', true, 0.7);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(ctx.resume).toHaveBeenCalled();
    expect(createdSources[0].loop).toBe(true);
    expect(createdSources[0].started).toBe(true);

    // Disable and re-enable: buffer should be reused without another fetch
    await engine.setChannelActive('rain', false, 0.7);
    await engine.setChannelActive('rain', true, 0.7);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('isolates load errors to the failing channel without disrupting others', async () => {
    const { ctx } = createMockAudioContext();
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('campfire')) {
        return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) };
      }
      return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) };
    });

    const engine = new SoundEngine({
      createContext: () => ctx,
      fetchFn: fetchMock as unknown as typeof fetch,
    });

    await engine.setChannelActive('campfire', true, 0.5);
    expect(engine.getChannelStatus('campfire').error).toBeTruthy();

    await engine.setChannelActive('rain', true, 0.6);
    expect(engine.getChannelStatus('rain').error).toBeNull();
    expect(engine.getChannelStatus('rain').loading).toBe(false);
  });

  it('ramps master gain down on mute/pause and restores on resume', async () => {
    const { ctx, createdGains } = createMockAudioContext();
    const fetchMock = vi.fn(async () => ({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(8),
    }));

    const engine = new SoundEngine({
      createContext: () => ctx,
      fetchFn: fetchMock as unknown as typeof fetch,
    });

    engine.setMasterVolume(0.8);
    await engine.setChannelActive('rain', true, 0.6);
    const masterGain = createdGains[0];

    engine.setPaused(true);
    expect(masterGain.gain.linearRampToValueAtTime).toHaveBeenLastCalledWith(0, expect.any(Number));

    engine.setPaused(false);
    expect(masterGain.gain.linearRampToValueAtTime).toHaveBeenLastCalledWith(0.8, expect.any(Number));
  });

  it('plays the chime buffer once without looping', async () => {
    const { ctx, createdSources } = createMockAudioContext();
    const fetchMock = vi.fn(async () => ({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(8),
    }));

    const engine = new SoundEngine({
      createContext: () => ctx,
      fetchFn: fetchMock as unknown as typeof fetch,
    });

    await engine.playChime();
    expect(createdSources).toHaveLength(1);
    expect(createdSources[0].loop).toBe(false);
    expect(createdSources[0].started).toBe(true);
  });
});
