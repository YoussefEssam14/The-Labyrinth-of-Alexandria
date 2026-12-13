/** Human-readable explanation of a server `LIFE_LOST` event. */
export function describeLifeLoss(cause: unknown, livesRemaining: number): string {
  const remaining = Math.max(0, Math.trunc(livesRemaining) || 0);
  const lives = remaining === 1 ? 'life' : 'lives';
  const source =
    cause === 'WELL' ? 'a well' : cause === 'ENEMY_CONTACT' ? 'an enemy' : null;

  return source
    ? `Life lost to ${source}! ${remaining} ${lives} remaining`
    : `Life lost! ${remaining} ${lives} remaining`;
}
