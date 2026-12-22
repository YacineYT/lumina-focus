export type SoundCategory = 'nature' | 'noise';

export type SoundChannelId =
  | 'rain'
  | 'forest-wind'
  | 'ocean-waves'
  | 'campfire'
  | 'thunderstorm'
  | 'flowing-river'
  | 'morning-birds'
  | 'night-crickets'
  | 'white-noise'
  | 'pink-noise'
  | 'brown-noise';

export interface SoundChannelDef {
  id: SoundChannelId;
  label: string;
  description: string;
  src: string;
  category: SoundCategory;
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
    category: 'nature',
    defaultVolume: 0.65,
  },
  {
    id: 'forest-wind',
    label: 'Forest Wind',
    description: 'Woodland breeze in trees',
    src: '/sounds/forest-wind.mp3',
    category: 'nature',
    defaultVolume: 0.5,
  },
  {
    id: 'ocean-waves',
    label: 'Ocean Waves',
    description: 'Slow shoreline surf',
    src: '/sounds/ocean-waves.mp3',
    category: 'nature',
    defaultVolume: 0.6,
  },
  {
    id: 'campfire',
    label: 'Campfire',
    description: 'Warm crackling wood fire',
    src: '/sounds/campfire.mp3',
    category: 'nature',
    defaultVolume: 0.55,
  },
  {
    id: 'thunderstorm',
    label: 'Thunderstorm',
    description: 'Distant rolling thunder',
    src: '/sounds/thunderstorm.mp3',
    category: 'nature',
    defaultVolume: 0.35,
  },
  {
    id: 'flowing-river',
    label: 'Flowing River',
    description: 'Gentle running stream',
    src: '/sounds/flowing-river.mp3',
    category: 'nature',
    defaultVolume: 0.55,
  },
  {
    id: 'morning-birds',
    label: 'Morning Birds',
    description: 'Gentle woodland birdsong',
    src: '/sounds/morning-birds.mp3',
    category: 'nature',
    defaultVolume: 0.4,
  },
  {
    id: 'night-crickets',
    label: 'Night Crickets',
    description: 'Calm evening ambience',
    src: '/sounds/night-crickets.mp3',
    category: 'nature',
    defaultVolume: 0.45,
  },
  {
    id: 'white-noise',
    label: 'White Noise',
    description: 'Smooth studying white noise',
    src: '/sounds/white-noise.wav',
    category: 'noise',
    defaultVolume: 0.45,
  },
  {
    id: 'pink-noise',
    label: 'Pink Noise',
    description: 'Warm, soft high-cut pink hush',
    src: '/sounds/pink-noise.wav',
    category: 'noise',
    defaultVolume: 0.45,
  },
  {
    id: 'brown-noise',
    label: 'Brown Noise',
    description: 'Deep velvety low-frequency rumble',
    src: '/sounds/brown-noise.wav',
    category: 'noise',
    defaultVolume: 0.55,
  },
];

export const SOUND_PRESETS: SoundPreset[] = [
  {
    id: 'rainy-camp',
    label: 'Rainy Camp',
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
      'morning-birds': 0.3,
    },
  },
  {
    id: 'night-forest',
    label: 'Night Forest',
    levels: {
      'night-crickets': 0.5,
      campfire: 0.45,
      'forest-wind': 0.25,
    },
  },
  {
    id: 'deep-focus',
    label: 'Deep Focus',
    levels: {
      'brown-noise': 0.55,
      rain: 0.4,
    },
  },
  {
    id: 'soft-mask',
    label: 'Soft Mask',
    levels: {
      'pink-noise': 0.45,
      'flowing-river': 0.4,
    },
  },
  {
    id: 'clear-all',
    label: 'Clear All',
    levels: {},
  },
];
