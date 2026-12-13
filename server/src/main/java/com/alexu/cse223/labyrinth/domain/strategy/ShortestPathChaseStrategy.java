package com.alexu.cse223.labyrinth.domain.strategy;

import java.util.ArrayDeque;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.Queue;

import com.alexu.cse223.labyrinth.domain.engine.RandomSource;
import com.alexu.cse223.labyrinth.domain.model.Direction;
import com.alexu.cse223.labyrinth.domain.model.Enemy;
import com.alexu.cse223.labyrinth.domain.model.GameState;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * {@link EnemyMovementStrategy} that uses breadth-first search to step along a shortest legal
 * path toward the hero, falling back to {@link RandomWalkStrategy} when the hero is unreachable
 * or already at the enemy's position.
 */
public class ShortestPathChaseStrategy implements EnemyMovementStrategy {
    private final RandomWalkStrategy fallback;

    /**
     * Creates a shortest-path chase strategy with a default {@link RandomWalkStrategy} fallback.
     */
    public ShortestPathChaseStrategy() {
        this(new RandomWalkStrategy());
    }

    /**
     * Creates a shortest-path chase strategy with a custom fallback movement strategy.
     *
     * @param fallback non-null {@link RandomWalkStrategy} used when the hero is unreachable or
     *                 already at the enemy's position
     * @throws NullPointerException if {@code fallback} is {@code null}
     */
    public ShortestPathChaseStrategy(RandomWalkStrategy fallback) {
        this.fallback = Objects.requireNonNull(fallback, "fallback must not be null");
    }

    /**
     * Computes the next step along a shortest path from the enemy to the hero using BFS (HARD level).
     * Never enters walls, wells, loopholes, or cells occupied by another enemy. If the hero is
     * already at the enemy's position or unreachable, delegates to the fallback strategy.
     *
     * @param enemy  enemy to move
     * @param state  current game state
     * @param random random source passed to the fallback strategy when needed
     * @return first {@link Position} on a shortest legal path toward the hero, or the fallback strategy's position if unreachable
     */
    @Override
    public Position nextPosition(Enemy enemy, GameState state, RandomSource random) {
        Position start = enemy.getPosition();
        Position target = state.getHero().getPosition();
        if (start.equals(target)) {
            return fallback.nextPosition(enemy, state, random);
        }

        Maze maze = state.getMaze();
        Queue<Position> queue = new ArrayDeque<>();
        Map<Position, Position> parent = new HashMap<>();

        parent.put(start, null);
        queue.add(start);

        while (!queue.isEmpty()) {
            Position curr = queue.poll();
            if (curr.equals(target)) {
                break;
            }
            for (Direction d : Direction.values()) {
                Position next = curr.step(d);
                if (!parent.containsKey(next)
                        && maze.inBounds(next)
                        && maze.cellAt(next).getType().isEnemyPassable()
                        && state.enemyAt(next).isEmpty()) {
                    parent.put(next, curr);
                    queue.add(next);
                }
            }
        }

        if (!parent.containsKey(target)) {
            return fallback.nextPosition(enemy, state, random);
        }

        Position step = target;
        while (!start.equals(parent.get(step))) {
            step = parent.get(step);
        }
        return step;
    }
}
