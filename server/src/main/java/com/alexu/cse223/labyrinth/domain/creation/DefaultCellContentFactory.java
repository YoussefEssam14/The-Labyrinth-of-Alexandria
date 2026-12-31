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
 * Default {@link CellContentFactory} spawning {@link Enemy} instances uniformly across distinct
 * {@code FLOOR} cells (excluding the maze entrance) and creating sequentially identified {@link Gem}
 * collectibles.
 */
public class DefaultCellContentFactory implements CellContentFactory {
    private int gemCounter = 0;

    /**
     * {@inheritDoc}
     * Excludes the maze entrance so enemies do not spawn on top of the hero at turn 0.
     */
    @Override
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
     * {@inheritDoc}
     */
    @Override
    public Gem createGem(Position at) {
        return new Gem(++gemCounter, at);
    }
}
