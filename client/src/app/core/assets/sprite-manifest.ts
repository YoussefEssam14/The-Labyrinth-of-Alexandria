import {
  MazeTheme,
  SpriteAnimationDefinition,
  SpriteAtlasDefinition,
  SpriteFrameDefinition,
} from './sprite.types';

const SHARED_SHEET_META = {
  frameWidth: 128,
  frameHeight: 128,
  columns: 16,
  rows: 16,
};

export const THEME_ATLASES: Record<MazeTheme, SpriteAtlasDefinition> = {
  pharaonic: { imageUrl: 'assets/themes/pharaonic/sprites.png', ...SHARED_SHEET_META },
  greek: { imageUrl: 'assets/themes/greek/sprites.png', ...SHARED_SHEET_META },
  alexandria: { imageUrl: 'assets/themes/alexandria/sprites.png', ...SHARED_SHEET_META },
  wwi: { imageUrl: 'assets/themes/wwi/sprites.png', ...SHARED_SHEET_META },
};

// Shared 16x16 layout across all 4 theme sheets (0-indexed row & col)
export const SPRITE_FRAMES: Record<string, SpriteFrameDefinition> = {
  // Hero walk: rows 0-3 (down, left, right, up), cols 0-3
  'hero-down-0': { row: 0, col: 0 },
  'hero-down-1': { row: 0, col: 1 },
  'hero-down-2': { row: 0, col: 2 },
  'hero-down-3': { row: 0, col: 3 },
  'hero-left-0': { row: 1, col: 0 },
  'hero-left-1': { row: 1, col: 1 },
  'hero-left-2': { row: 1, col: 2 },
  'hero-left-3': { row: 1, col: 3 },
  'hero-right-0': { row: 2, col: 0 },
  'hero-right-1': { row: 2, col: 1 },
  'hero-right-2': { row: 2, col: 2 },
  'hero-right-3': { row: 2, col: 3 },
  'hero-up-0': { row: 3, col: 0 },
  'hero-up-1': { row: 3, col: 1 },
  'hero-up-2': { row: 3, col: 2 },
  'hero-up-3': { row: 3, col: 3 },

  // Enemies: rows 4-7 (down, left, right, up), 2 frames per enemy
  'enemy-0-down-0': { row: 4, col: 0 },
  'enemy-0-down-1': { row: 4, col: 1 },
  'enemy-1-down-0': { row: 4, col: 2 },
  'enemy-1-down-1': { row: 4, col: 3 },
  'enemy-2-down-0': { row: 4, col: 4 },
  'enemy-2-down-1': { row: 4, col: 5 },

  // Gems: row 8
  'gem-0': { row: 8, col: 0 },
  'gem-1': { row: 8, col: 1 },

  // Compass: row 10, cols 0-15 (16 headings clockwise from North in 22.5 deg steps)
  ...Object.fromEntries(Array.from({ length: 16 }, (_, i) => [`compass-${i}`, { row: 10, col: i }])),

  // Items: row 11
  'item-entrance': { row: 11, col: 0 },
  'item-exit': { row: 11, col: 1 },
  'item-well': { row: 11, col: 2 },
  'item-loophole': { row: 11, col: 3 },

  // Tiles: row 12+
  'tile-floor': { row: 12, col: 0 },
  'tile-wall': { row: 12, col: 1 },
  'tile-entrance': { row: 11, col: 0 },
  'tile-exit': { row: 11, col: 1 },
  'tile-well': { row: 11, col: 2 },
  'tile-loophole': { row: 11, col: 3 },
};

export const SPRITE_ANIMATIONS: Record<string, SpriteAnimationDefinition> = {
  'hero-idle': {
    frames: ['hero-down-0', 'hero-down-1', 'hero-down-2', 'hero-down-3'],
    frameDurationMs: 200,
    loop: true,
  },
  'gem-pulse': {
    frames: ['gem-0', 'gem-1'],
    frameDurationMs: 350,
    loop: true,
  },
};
