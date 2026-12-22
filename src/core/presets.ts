export type SoundChannelId =
  | 'rain'
  | 'forest-wind'
  | 'ocean-waves'
  | 'campfire'
  | 'thunderstorm'
  | 'flowing-river';

export interface SoundChannelDef {
  id: SoundChannelId;
  label: string;
  description: string;
  src: string;
  defaultVolume: number;
}

export interface SoundPreset {
  id: string;
  label: string;
  levels: Partial<Record<SoundChannelId, number>>;
}

export const CHIME_SRC = '/sounds/chime.mp3';

export const SOUND_CHANNELS: SoundChannelDef[] = [
  {
    id: 'rain',
    label: 'Rain',
    description: 'Steady soft rainfall',
    src: '/sounds/rain.mp3',
    defaultVolume: 0.65,
  },
  {
    id: 'forest-wind',
    label: 'Forest Wind',
    description: 'Woodland breeze in trees',
    src: '/sounds/forest-wind.mp3',
    defaultVolume: 0.5,
  },
  {
    id: 'ocean-waves',
    label: 'Ocean Waves',
    description: 'Slow shoreline surf',
    src: '/sounds/ocean-waves.mp3',
    defaultVolume: 0.6,
  },
  {
    id: 'campfire',
    label: 'Campfire',
    description: 'Warm crackling wood fire',
    src: '/sounds/campfire.mp3',
    defaultVolume: 0.55,
  },
  {
    id: 'thunderstorm',
    label: 'Thunderstorm',
    description: 'Distant rolling thunder',
    src: '/sounds/thunderstorm.mp3',
    defaultVolume: 0.35,
  },
  {
    id: 'flowing-river',
    label: 'Flowing River',
    description: 'Gentle running stream',
    src: '/sounds/flowing-river.mp3',
    defaultVolume: 0.55,
  },
];

export const SOUND_PRESETS: SoundPreset[] = [
  {
    id: 'rainy-cabin',
    label: 'Rainy Cabin',
    levels: {
      rain: 0.65,
      campfire: 0.5,
      thunderstorm: 0.25,
    },
  },
  {
    id: 'ocean-breeze',
    label: 'Ocean Breeze',
    levels: {
      'ocean-waves': 0.7,
      'forest-wind': 0.35,
    },
  },
  {
    id: 'deep-focus',
    label: 'Deep Focus',
    levels: {
      'flowing-river': 0.55,
      rain: 0.45,
    },
  },
  {
    id: 'clear-all',
    label: 'Clear All',
    levels: {},
  },
];
