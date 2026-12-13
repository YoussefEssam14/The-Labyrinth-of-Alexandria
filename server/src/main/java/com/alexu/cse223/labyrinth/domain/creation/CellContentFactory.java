package com.alexu.cse223.labyrinth.domain.creation;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import com.alexu.cse223.labyrinth.domain.engine.RandomSource;
import com.alexu.cse223.labyrinth.domain.model.Enemy;
import com.alexu.cse223.labyrinth.domain.model.Gem;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * Factory for spawning {@link Enemy} instances and creating sequentially identified {@link Gem}
 * collectibles on {@link Maze} floor cells.
 */
public class CellContentFactory {
    private int gemCounter = 0;

    /**
     * Spawns {@code n} enemies on distinct {@code FLOOR} cells of {@code m} using
     * {@code r}.
     * Excludes the maze entrance so enemies do not spawn on top of the hero at turn
     * 0.
     *
     * @param m maze to place enemies in
     * @param n number of enemies to spawn (must be non-negative and at most the
     *          free floor count)
     * @param r deterministic {@link RandomSource} used to select spawn positions
     * @return mutable list of {@code n} spawned {@link Enemy} instances
     * @throws IllegalArgumentException if {@code n < 0} or {@code n} exceeds
     *                                  available floor cells
     */
    public List<Enemy> createEnemies(Maze m, int n, RandomSource r) {
        if (n < 0) {
            throw new IllegalArgumentException("Enemy count must be non-negative: " + n);
        }

        List<Position> candidates = new ArrayList<>(m.freeFloor(Set.of(m.getEntrance())));

        if (n > candidates.size()) {
            throw new IllegalArgumentException(
                    "Not enough free floor cells (" + candidates.size() + ") for " + n + " enemies");
        }

        List<Enemy> enemies = new ArrayList<>();
        for (int i = 0; i < n; ++i) {
            Position chosen = candidates.remove(r.nextInt(candidates.size()));
            enemies.add(new Enemy(i + 1, chosen));
        }

        return enemies;
    }

    /**
     * Creates a collectible gem at {@code at}.
     *
     * @param at floor {@link Position} where the gem is placed
     * @return new {@link Gem} instance
     */
    public Gem createGem(Position at) {
        return new Gem(++gemCounter, at);
    }
}
