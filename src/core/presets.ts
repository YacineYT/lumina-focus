export type SoundCategory = 'nature' | 'cozy';

export type SoundChannelId =
  | 'rain'
  | 'rain-on-window'
  | 'forest-wind'
  | 'ocean-waves'
  | 'campfire'
  | 'thunderstorm'
  | 'flowing-river'
  | 'morning-birds'
  | 'night-crickets'
  | 'coffee-shop'
  | 'train-ride'
  | 'vinyl-crackle';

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
    id: 'rain-on-window',
    label: 'Rain on Window',
    description: 'Soft rain against glass',
    src: '/sounds/rain-on-window.mp3',
    category: 'cozy',
    defaultVolume: 0.65,
  },
  {
    id: 'campfire',
    label: 'Campfire',
    description: 'Warm crackling wood fire',
    src: '/sounds/campfire.mp3',
    category: 'cozy',
    defaultVolume: 0.55,
  },
  {
    id: 'coffee-shop',
    label: 'Coffee Shop',
    description: 'Warm ambient café hum',
    src: '/sounds/coffee-shop.mp3',
    category: 'cozy',
    defaultVolume: 0.55,
  },
  {
    id: 'train-ride',
    label: 'Train Ride',
    description: 'Rhythmic rail cabin hum',
    src: '/sounds/train-ride.mp3',
    category: 'cozy',
    defaultVolume: 0.4,
  },
  {
    id: 'vinyl-crackle',
    label: 'Vinyl Crackle',
    description: 'Warm lo-fi dust texture',
    src: '/sounds/vinyl-crackle.mp3',
    category: 'cozy',
    defaultVolume: 0.3,
  },
];

export const SOUND_PRESETS: SoundPreset[] = [
  {
    id: 'rainy-cabin',
    label: 'Rainy Cabin',
    levels: {
      'rain-on-window': 0.65,
      campfire: 0.5,
      thunderstorm: 0.25,
    },
  },
  {
    id: 'cozy-cafe',
    label: 'Cozy Café',
    levels: {
      'coffee-shop': 0.55,
      'rain-on-window': 0.4,
      'vinyl-crackle': 0.3,
    },
  },
  {
    id: 'night-study',
    label: 'Night Study',
    levels: {
      'night-crickets': 0.45,
      campfire: 0.4,
      'train-ride': 0.35,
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
