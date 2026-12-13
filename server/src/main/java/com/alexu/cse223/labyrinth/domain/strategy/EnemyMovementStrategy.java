package com.alexu.cse223.labyrinth.domain.strategy;

import com.alexu.cse223.labyrinth.domain.engine.RandomSource;
import com.alexu.cse223.labyrinth.domain.model.Enemy;
import com.alexu.cse223.labyrinth.domain.model.GameState;
import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * Strategy contract for determining an {@link Enemy}'s next grid {@link Position} during a turn.
 */
public interface EnemyMovementStrategy {

    /**
     * Chooses the next grid coordinate for {@code enemy} for the current turn.
     * Implementations must stay within maze bounds, enter only enemy-passable tiles,
     * and never step onto a cell already occupied by another enemy.
     *
     * @param enemy  the enemy to move
     * @param state  current game state snapshot
     * @param random deterministic random source for tie-breaking or stochastic moves
     * @return chosen {@link Position}, or {@code enemy.getPosition()} if boxed in
     */
    Position nextPosition(Enemy enemy, GameState state, RandomSource random);
}
