import { Injectable } from '@angular/core';
import { MazeTheme } from './sprite.types';

interface ThemePalette {
  floorBase: string;
  floorStone: string;
  floorGrout: string;
  wallTop: number;
  accentGold: number;
  portalCyan: number;
  wellGlow: number;
}

const THEME_PALETTES_3D: Record<MazeTheme, ThemePalette> = {
  pharaonic: {
    floorBase: '#5d462b',
    floorStone: '#6f5536',
    floorGrout: '#271b0f',
    wallTop: 0x2a1d11,
    accentGold: 0xf4c45d,
    portalCyan: 0x35e0d5,
    wellGlow: 0x1da8a0,
  },
  alexandria: {
    floorBase: '#6b5a42',
    floorStone: '#7d6a50',
    floorGrout: '#2d2419',
    wallTop: 0x2c2319,
    accentGold: 0xeac26b,
    portalCyan: 0x42e8e0,
    wellGlow: 0x26b2ba,
  },
  greek: {
    floorBase: '#68655a',
    floorStone: '#7a776b',
    floorGrout: '#2a2822',
    wallTop: 0x2d2b25,
    accentGold: 0xe3ca78,
    portalCyan: 0x4ce4ff,
    wellGlow: 0x2cb0c8,
  },
  wwi: {
    floorBase: '#3d3328',
    floorStone: '#4b3f32',
    floorGrout: '#19140f',
    wallTop: 0x211b14,
    accentGold: 0xc9a354,
    portalCyan: 0x34d1c6,
    wellGlow: 0x1f8e88,
  },
};

/** CSS declarations that paint one board layer. */
export type MazeStyle = Record<string, string>;

/** Every painted sprite that lives in a theme's `board/` folder. */
export type BoardArt =
  | 'hero'
  | 'enemy-1'
  | 'enemy-2'
  | 'enemy-3'
  | 'wall'
  | 'loophole'
  | 'well'
  | 'gem'
  | 'entrance';

/** The four character roles, in the order they appear on the pack sheet. */
export type CharacterRole = 'hero' | 'enemy-1' | 'enemy-2' | 'enemy-3';
export type CharacterDirection = 'down' | 'left' | 'right' | 'up';

/** The physical maze tile a cell asks for. */
export type TileKind = 'floor' | 'wall' | 'loophole' | 'well' | 'entrance' | 'exit';

function hexNumberToCss(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

/**
 * @brief Paints the maze board from the four per-theme painted sprite sheets.
 *
 * Each theme ships a 4x3 sheet of characters, walls, floors and props. The
 * build step slices that sheet into individual square PNGs under
 * {@code assets/themes/<theme>/board/}, which lets the board stay crisp at any
 * cell size and keeps every theme visually distinct.
 */
@Injectable({ providedIn: 'root' })
export class MazeSpritesService {
  /** Public URL of one sliced sprite. */
  artPath(theme: MazeTheme, art: BoardArt): string {
    return `assets/themes/${theme}/board/${art}.png`;
  }

  /** Painted floor colour for a theme (matches 3D maze palette). */
  floorColor(theme: MazeTheme): string {
    return THEME_PALETTES_3D[theme].floorBase;
  }

  /** Dark wall mortar colour for a theme (matches 3D maze palette). */
  wallColor(theme: MazeTheme): string {
    return hexNumberToCss(THEME_PALETTES_3D[theme].wallTop);
  }

  /** Brass accent for the board frame and HUD highlight (matches 3D maze palette). */
  accentColor(theme: MazeTheme): string {
    return hexNumberToCss(THEME_PALETTES_3D[theme].accentGold);
  }

  /**
   * Style that paints a sliced sprite.
   *
   * @param theme active maze theme
   * @param art   sprite name inside the theme's `board/` folder
   * @param fit   `contain` keeps the art's aspect ratio, `cover` fills the cell
   */
  artStyle(theme: MazeTheme, art: BoardArt, fit: string = 'contain'): MazeStyle {
    return {
      'background-image': `url(${this.artPath(theme, art)})`,
      'background-repeat': 'no-repeat',
      'background-position': 'center',
      'background-size': fit,
    };
  }

  /**
   * Style for a walkable or blocking cell.
   *
   * Walls use the painted wall block, floors use the theme floor tile, and the
   * exit reuses the grand entrance art with a golden glow so it reads as a goal.
   */
  tileStyle(theme: MazeTheme, kind: TileKind): MazeStyle {
    const palette = THEME_PALETTES_3D[theme];
    const floor = palette.floorBase;
    const portalCyan = hexNumberToCss(palette.portalCyan);
    const wellGlow = hexNumberToCss(palette.wellGlow);
    const accentGold = hexNumberToCss(palette.accentGold);

    switch (kind) {
      case 'wall':
        return {
          ...this.artStyle(theme, 'wall', '108% 108%'),
          'background-color': this.wallColor(theme),
        };
      case 'loophole':
        return {
          ...this.artStyle(theme, 'loophole', '108% 108%'),
          'background-color': this.wallColor(theme),
          filter: `drop-shadow(0 0 8px ${portalCyan})`,
        };
      case 'well':
        return {
          ...this.artStyle(theme, 'well', 'contain'),
          'background-color': floor,
          filter: `drop-shadow(0 0 8px ${wellGlow})`,
        };
      case 'entrance':
        return {
          ...this.artStyle(theme, 'entrance', 'contain'),
          'background-color': floor,
        };
      case 'exit':
        return {
          ...this.artStyle(theme, 'entrance', 'contain'),
          'background-color': floor,
          filter: `sepia(0.55) saturate(1.7) brightness(1.12) drop-shadow(0 0 8px ${accentGold})`,
        };
      default:
        // Flagstone 2x2 stone pattern matching the 3D maze's procedural floor.
        return {
          'background-color': floor,
          'background-image': `repeating-conic-gradient(${palette.floorBase} 0% 25%, ${palette.floorStone} 0% 50%)`,
          'background-size': '50% 50%',
          'box-shadow': `inset 0 0 0 1px ${palette.floorGrout}`,
        };
    }
  }

  /** Style for a hero or enemy sprite. */
  characterStyle(theme: MazeTheme, role: CharacterRole): MazeStyle {
    return this.artStyle(theme, role, 'contain');
  }

  /** Style for a collectible gem, lifted with a soft glow. */
  gemStyle(theme: MazeTheme): MazeStyle {
    const gemTheme: MazeTheme = theme === 'wwi' ? 'greek' : theme;
    return {
      ...this.artStyle(gemTheme, 'gem', 'contain'),
      filter: 'drop-shadow(0 0 6px rgba(255, 235, 150, 0.85))',
    };
  }
}
