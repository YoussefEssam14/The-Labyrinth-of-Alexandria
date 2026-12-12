import { Injectable } from '@angular/core';
import { MazeTheme } from './sprite.types';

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

/** Base colours sampled from each theme's painted floor tiles. */
const FLOOR_TINT: Record<MazeTheme, string> = {
  wwi: '#5c4a35',
  alexandria: '#cbb083',
  pharaonic: '#c59a5e',
  greek: '#cfc8b3',
};

/** Dark grout used behind wall art so transparent corners read as shadow. */
const WALL_TINT: Record<MazeTheme, string> = {
  wwi: '#241c13',
  alexandria: '#2a2118',
  pharaonic: '#2c2013',
  greek: '#24221c',
};

/** Per-theme brass accent used for the board frame and HUD trim. */
const ACCENT_TINT: Record<MazeTheme, string> = {
  wwi: '#a8863f',
  alexandria: '#d9b45f',
  pharaonic: '#e0b24a',
  greek: '#cdb56b',
};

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

  /** Painted floor colour for a theme. */
  floorColor(theme: MazeTheme): string {
    return FLOOR_TINT[theme];
  }

  /** Dark wall mortar colour for a theme. */
  wallColor(theme: MazeTheme): string {
    return WALL_TINT[theme];
  }

  /** Brass accent for the board frame and HUD highlight. */
  accentColor(theme: MazeTheme): string {
    return ACCENT_TINT[theme];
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
    const floor = this.floorColor(theme);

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
        };
      case 'well':
        return {
          ...this.artStyle(theme, 'well', 'contain'),
          'background-color': floor,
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
          filter: 'sepia(0.55) saturate(1.7) brightness(1.12) drop-shadow(0 0 8px rgba(255, 206, 92, 0.85))',
        };
      default:
        // Empty floor cells stay flat: a solid theme colour reads better than
        // repeating the painted diamond tile under every wall.
        return {
          'background-color': floor,
        };
    }
  }

  /** Style for a hero or enemy sprite. */
  characterStyle(theme: MazeTheme, role: CharacterRole): MazeStyle {
    return this.artStyle(theme, role, 'contain');
  }

  /** Style for a collectible gem, lifted with a soft glow. */
  gemStyle(theme: MazeTheme): MazeStyle {
    return {
      ...this.artStyle(theme, 'gem', 'contain'),
      filter: 'drop-shadow(0 0 6px rgba(255, 235, 150, 0.85))',
    };
  }
}
