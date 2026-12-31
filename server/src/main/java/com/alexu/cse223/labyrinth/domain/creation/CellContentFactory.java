package com.alexu.cse223.labyrinth.domain.creation;

import java.util.List;

import com.alexu.cse223.labyrinth.domain.engine.RandomSource;
import com.alexu.cse223.labyrinth.domain.model.Enemy;
import com.alexu.cse223.labyrinth.domain.model.Gem;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * Abstract factory for creating {@link Enemy} instances and {@link Gem} collectibles
 * placed on {@link Maze} floor cells. Implementations can vary spawn placement rules
 * or entity construction without changing callers.
 */
public interface CellContentFactory {

    /**
     * Spawns {@code n} enemies on distinct {@code FLOOR} cells of {@code m} using {@code r}.
     *
     * @param m maze to place enemies in
     * @param n number of enemies to spawn (must be non-negative and at most the available floor count)
     * @param r deterministic {@link RandomSource} used to select spawn positions
     * @return mutable list of {@code n} spawned {@link Enemy} instances
     * @throws IllegalArgumentException if {@code n < 0} or {@code n} exceeds available floor cells
     */
    List<Enemy> createEnemies(Maze m, int n, RandomSource r);

    /**
     * Creates a collectible gem at {@code at}.
     *
     * @param at floor {@link Position} where the gem is placed
     * @return new {@link Gem} instance
     */
    Gem createGem(Position at);
}
