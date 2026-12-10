# Play One Turn

**Actor:** Player
**Precondition:** the game is `IN_PROGRESS`.
**Trigger:** the player picks a direction: `UP`, `DOWN`, `LEFT` or `RIGHT`.

## Main flow

1. The player picks a direction.
2. The hero moves one cell that way and the turn counter goes up by one.
3. The system applies the effect of the cell the hero landed on (A2 to A5). A plain `FLOOR` cell has no effect.
4. Every enemy moves one cell, using the strategy of the level chosen when the game started.
5. The system checks again whether an enemy now shares the hero's cell (A4).
6. With probability p, and only while fewer than G gems are on the board, a gem appears on a random free `FLOOR` cell.
7. The HUD shows the new lives, position, turn number, compass bearing, gems collected and level.

## Alternative flows

**A1. Blocked move** (step 2). The target is a `WALL` or outside the grid, so the system rejects the move; the turn counter stays the same and no enemy moves.

**A2. Loophole** (step 3). The hero jumps to the paired loophole without losing a life, and landing there doesn't trigger the partner again.

**A3. Gem** (step 3). The hero gains one life, up to a maximum of 5, and the gem disappears.

**A4. Well or enemy** (step 3 or 5). The hero loses one life and goes back to the `ENTRANCE`. If that was the last life, continue with A6.

**A5. Exit** (step 3). The game ends as `WON`. Enemies don't move; the flow skips to step 7 and the final score appears (gems, turns, lives left, elapsed time).

**A6. Last life lost** (step 3 or 5). The game ends as `LOST`, the flow skips to step 7 and the final score appears.

**A7. Game already over** (step 1). The game is `WON` or `LOST`, so the system rejects the move.
