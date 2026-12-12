import { MazeTheme } from './sprite.types';

/**
 * Maps maze names to their visual themes.
 * 
 * The backend provides maze names through MazeSummaryDto. The frontend
 * determines which sprite atlas and tile set to use based on the name.
 * Any maze not explicitly mapped defaults to 'pharaonic'.
 */

/** Fallback art theme for any maze that is not explicitly mapped. */
export const DEFAULT_MAZE_THEME: MazeTheme = 'pharaonic';

/** Full-screen frame used when a maze has no explicit background. */
export const DEFAULT_MAZE_BACKGROUND = `assets/themes/${DEFAULT_MAZE_THEME}/gameplay-ui.png`;

/**
 * Maps known maze names to their themes and backgrounds.
 * Case-insensitive partial matching is used.
 */
interface ThemeMapping {
  keywords: string[];
  theme: MazeTheme;
  background: string;
}

const THEME_MAPPINGS: ThemeMapping[] = [
  {
    keywords: ['wwi', 'trench', 'trenches'],
    theme: 'wwi',
    background: 'assets/themes/wwi/gameplay-ui.png',
  },
  {
    keywords: ['alexandria', 'library'],
    theme: 'alexandria',
    background: 'assets/themes/alexandria/gameplay-ui.png',
  },
  {
    keywords: ['pharaonic', 'egypt', 'pharaoh', 'egyptian'],
    theme: 'pharaonic',
    background: 'assets/themes/pharaonic/gameplay-ui.png',
  },
  {
    keywords: ['greek', 'greece', 'ancient greece'],
    theme: 'greek',
    background: 'assets/themes/greek/gameplay-ui.png',
  },
];

/**
 * Determines the visual theme for a maze based on its name.
 * 
 * @param mazeName - The name from MazeSummaryDto (backend)
 * @returns The theme identifier for asset loading
 * 
 * @example
 * themeForMazeName('WWI Trenches') // => 'wwi'
 * themeForMazeName('Pharaonic Egypt') // => 'pharaonic'
 * themeForMazeName('Custom Maze') // => 'pharaonic' (default)
 */
export function themeForMazeName(mazeName: string | null | undefined): MazeTheme {
  if (!mazeName) return DEFAULT_MAZE_THEME;
  
  const normalized = mazeName.toLowerCase().trim();
  
  for (const mapping of THEME_MAPPINGS) {
    for (const keyword of mapping.keywords) {
      if (normalized.includes(keyword)) {
        return mapping.theme;
      }
    }
  }
  
  // Default to pharaonic for all unrecognized maze names
  return DEFAULT_MAZE_THEME;
}

/**
 * Resolves the full-screen background for a maze based on its name.
 * Defaults to the pharaonic frame for any maze that doesn't match.
 * 
 * @param mazeName - The name from MazeSummaryDto (backend)
 * @returns Path to the background image
 */
export function backgroundForMazeName(mazeName: string | null | undefined): string {
  if (!mazeName) return DEFAULT_MAZE_BACKGROUND;
  
  const normalized = mazeName.toLowerCase().trim();
  
  for (const mapping of THEME_MAPPINGS) {
    for (const keyword of mapping.keywords) {
      if (normalized.includes(keyword)) {
        return mapping.background;
      }
    }
  }
  
  return DEFAULT_MAZE_BACKGROUND;
}

/**
 * @deprecated Use themeForMazeName instead. This ID-based lookup is kept for backward compatibility.
 * Resolves the art theme for a maze id (legacy).
 */
export function themeForMaze(id: number | null | undefined): MazeTheme {
  // Legacy ID-to-theme mapping for backward compatibility
  const legacyMap: Record<number, MazeTheme> = {
    1: 'wwi',
    2: 'alexandria',
    3: 'pharaonic',
    4: 'greek',
  };
  return id != null ? legacyMap[id] ?? DEFAULT_MAZE_THEME : DEFAULT_MAZE_THEME;
}

/**
 * @deprecated Use backgroundForMazeName instead. This ID-based lookup is kept for backward compatibility.
 * Resolves the full-screen background for a maze id (legacy).
 */
export function backgroundForMaze(id: number | null | undefined): string {
  const legacyMap: Record<number, string> = {
    1: 'assets/themes/wwi/gameplay-ui.png',
    2: 'assets/themes/alexandria/gameplay-ui.png',
    3: 'assets/themes/pharaonic/gameplay-ui.png',
    4: 'assets/themes/greek/gameplay-ui.png',
  };
  return id != null ? legacyMap[id] ?? DEFAULT_MAZE_BACKGROUND : DEFAULT_MAZE_BACKGROUND;
}

/**
 * @deprecated Legacy function kept for backward compatibility. Use themeForMazeName instead.
 */
export function themeMazeFor(id: number | null | undefined): any {
  return null;
}
