import {
  SpriteAnimationDefinition,
  SpriteAtlasDefinition,
  SpriteFrameDefinition,
} from './sprite.types';

export const SPRITE_ATLASES: Record<string, SpriteAtlasDefinition> = {
  hero: {
    imageUrl: 'assets/sprites/hero.png',
    frameWidth: 480,
    frameHeight: 480,
    columns: 4,
    rows: 4,
  },
  enemies: {
    imageUrl: 'assets/sprites/enemies.png',
    frameWidth: 480,
    frameHeight: 480,
    columns: 4,
    rows: 4,
  },
  tiles: {
    imageUrl: 'assets/sprites/tiles.png',
    frameWidth: 480,
    frameHeight: 480,
    columns: 4,
    rows: 4,
  },
  props: {
    imageUrl: 'assets/sprites/maze-props.png',
    frameWidth: 480,
    frameHeight: 480,
    columns: 4,
    rows: 4,
  },
  hud: {
    imageUrl: 'assets/sprites/hud-items.png',
    frameWidth: 480,
    frameHeight: 480,
    columns: 4,
    rows: 4,
  },
  compass: {
    imageUrl: 'assets/sprites/compass.png',
    frameWidth: 313,
    frameHeight: 313,
    columns: 4,
    rows: 4,
  },
};

export const SPRITE_FRAMES: Record<string, SpriteFrameDefinition> = {
  'tile-floor': { atlas: 'tiles', index: 0 },
  'tile-wall': { atlas: 'tiles', index: 1 },
  'tile-entrance': { atlas: 'tiles', index: 2 },
  'tile-exit': { atlas: 'tiles', index: 3 },
  'tile-well': { atlas: 'props', index: 0 },
  'tile-loophole': { atlas: 'props', index: 1 },
  'gem-0': { atlas: 'hud', index: 0 },
  'gem-1': { atlas: 'hud', index: 1 },
  'heart-full': { atlas: 'hud', index: 2 },
  'hero-idle-0': { atlas: 'hero', index: 0 },
  'hero-idle-1': { atlas: 'hero', index: 1 },
  'hero-idle-2': { atlas: 'hero', index: 2 },
  'hero-idle-3': { atlas: 'hero', index: 3 },
  'enemy-random': { atlas: 'enemies', index: 0 },
  'enemy-greedy': { atlas: 'enemies', index: 1 },
  'enemy-astar': { atlas: 'enemies', index: 2 },
  ...Object.fromEntries(
    Array.from({ length: 16 }, (_, i) => [`compass-${i}`, { atlas: 'compass', index: i }]),
  ),
};

export const SPRITE_ANIMATIONS: Record<string, SpriteAnimationDefinition> = {
  'hero-idle': {
    frames: ['hero-idle-0', 'hero-idle-1', 'hero-idle-2', 'hero-idle-3'],
    frameDurationMs: 200,
    loop: true,
  },
  'gem-pulse': {
    frames: ['gem-0', 'gem-1'],
    frameDurationMs: 350,
    loop: true,
  },
};
