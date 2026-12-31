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
 * {@link CellContentFactory} variant that spawns {@link Enemy} instances only on {@code FLOOR}
 * cells at least a configured minimum Manhattan distance from the maze entrance.
 */
public class SafeZoneCellContentFactory implements CellContentFactory {
    private final int minDistanceFromEntrance;
    private int gemCounter = 0;

    /**
     * Constructs a safe-zone factory requiring enemies to spawn at least
     * {@code minDistanceFromEntrance} Manhattan steps away from the entrance.
     *
     * @param minDistanceFromEntrance minimum Manhattan distance from {@link Maze#getEntrance()} ({@code >= 0})
     * @throws IllegalArgumentException if {@code minDistanceFromEntrance < 0}
     */
    public SafeZoneCellContentFactory(int minDistanceFromEntrance) {
        if (minDistanceFromEntrance < 0) {
            throw new IllegalArgumentException(
                    "minDistanceFromEntrance must be non-negative: " + minDistanceFromEntrance);
        }
        this.minDistanceFromEntrance = minDistanceFromEntrance;
    }

    /**
     * {@inheritDoc}
     * Restricts candidate floor cells to those at least {@code minDistanceFromEntrance}
     * Manhattan steps away from the entrance.
     */
    @Override
    public List<Enemy> createEnemies(Maze m, int n, RandomSource r) {
        if (n < 0) {
            throw new IllegalArgumentException("Enemy count must be non-negative: " + n);
        }

        Position entrance = m.getEntrance();
        List<Position> candidates = new ArrayList<>();
        for (Position p : m.freeFloor(Set.of(entrance))) {
            if (p.manhattan(entrance) >= minDistanceFromEntrance) {
                candidates.add(p);
            }
        }

        if (n > candidates.size()) {
            throw new IllegalArgumentException(
                    "Not enough safe floor cells (" + candidates.size() + ") at distance >= "
                            + minDistanceFromEntrance + " for " + n + " enemies");
        }

        List<Enemy> enemies = new ArrayList<>();
        for (int i = 0; i < n; ++i) {
            Position chosen = candidates.remove(r.nextInt(candidates.size()));
            enemies.add(new Enemy(i + 1, chosen));
        }

        return enemies;
    }

    /**
     * {@inheritDoc}
     */
    @Override
    public Gem createGem(Position at) {
        return new Gem(++gemCounter, at);
    }

    /**
     * Returns the configured minimum Manhattan distance from the entrance.
     *
     * @return minimum safe distance
     */
    public int getMinDistanceFromEntrance() {
        return minDistanceFromEntrance;
    }
}
