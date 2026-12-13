import {
  DEFAULT_MAZE_BACKGROUND,
  DEFAULT_MAZE_THEME,
  backgroundForMazeName,
  themeForMazeName,
} from './maze-theme';

describe('maze theme catalogue', () => {
  it('maps known maze names to their themes (case-insensitive)', () => {
    expect(themeForMazeName('WWI Trenches')).toBe('wwi');
    expect(themeForMazeName('Library Of Alexandria')).toBe('alexandria');
    expect(themeForMazeName('Pharaonic Egypt')).toBe('pharaonic');
    expect(themeForMazeName('Greek Acropolis')).toBe('greek');
  });

  it('falls back to the pharaonic theme for a new or unknown maze', () => {
    expect(DEFAULT_MAZE_THEME).toBe('pharaonic');
    expect(themeForMazeName('Sunken Vault')).toBe('pharaonic');
    expect(themeForMazeName('Clockwork Foundry')).toBe('pharaonic');
    expect(themeForMazeName(null)).toBe('pharaonic');
    expect(themeForMazeName(undefined)).toBe('pharaonic');
  });

  it('resolves the matching background and falls back for unknown names', () => {
    expect(DEFAULT_MAZE_BACKGROUND).toBe('assets/themes/pharaonic/gameplay-ui.png');
    expect(backgroundForMazeName('WWI Trenches')).toBe('assets/themes/wwi/gameplay-ui.png');
    expect(backgroundForMazeName('Library Of Alexandria')).toBe(
      'assets/themes/alexandria/gameplay-ui.png',
    );
    expect(backgroundForMazeName('Greek Acropolis')).toBe('assets/themes/greek/gameplay-ui.png');
    expect(backgroundForMazeName('Sunken Vault')).toBe(DEFAULT_MAZE_BACKGROUND);
    expect(backgroundForMazeName(null)).toBe(DEFAULT_MAZE_BACKGROUND);
  });
});
