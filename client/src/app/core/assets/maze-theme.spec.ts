import {
  DEFAULT_MAZE_BACKGROUND,
  DEFAULT_MAZE_THEME,
  backgroundForMaze,
  themeForMaze,
  themeMazeFor,
} from './maze-theme';

describe('maze theme catalogue', () => {
  it('maps the four campaign ids to their themes', () => {
    expect(themeForMaze(1)).toBe('wwi');
    expect(themeForMaze(2)).toBe('alexandria');
    expect(themeForMaze(3)).toBe('pharaonic');
    expect(themeForMaze(4)).toBe('greek');
  });

  it('falls back to the pharaonic theme for a new or unknown maze', () => {
    expect(themeForMaze(99)).toBe('pharaonic');
    expect(themeForMaze(null)).toBe('pharaonic');
    expect(themeForMaze(undefined)).toBe('pharaonic');
  });

  it('exposes the pharaonic fallback background', () => {
    expect(DEFAULT_MAZE_THEME).toBe('pharaonic');
    expect(DEFAULT_MAZE_BACKGROUND).toBe('assets/themes/pharaonic/gameplay-ui.png');
    expect(backgroundForMaze(99)).toBe(DEFAULT_MAZE_BACKGROUND);
    expect(backgroundForMaze(1)).toBe('assets/themes/wwi/gameplay-ui.png');
  });

  it('returns no catalogue entry for an unknown id', () => {
    expect(themeMazeFor(99)).toBeNull();
    expect(themeMazeFor(1)?.name).toBe('WWI Trenches');
  });
});
