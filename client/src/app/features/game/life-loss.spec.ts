import { describeLifeLoss } from './life-loss';

describe('describeLifeLoss', () => {
  it('names an enemy contact as the cause', () => {
    expect(describeLifeLoss('ENEMY_CONTACT', 2)).toBe(
      'Life lost to an enemy! 2 lives remaining',
    );
  });

  it('names a well as the cause', () => {
    expect(describeLifeLoss('WELL', 1)).toBe('Life lost to a well! 1 life remaining');
  });

  it('falls back to a generic message for unknown causes', () => {
    expect(describeLifeLoss(undefined, 3)).toBe('Life lost! 3 lives remaining');
  });
});
