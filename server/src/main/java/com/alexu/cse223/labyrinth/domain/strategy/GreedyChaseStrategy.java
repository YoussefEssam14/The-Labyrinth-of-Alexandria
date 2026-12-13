package com.alexu.cse223.labyrinth.domain.strategy;

import java.util.Objects;

import com.alexu.cse223.labyrinth.domain.engine.RandomSource;
import com.alexu.cse223.labyrinth.domain.model.Direction;
import com.alexu.cse223.labyrinth.domain.model.Enemy;
import com.alexu.cse223.labyrinth.domain.model.GameState;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * {@link EnemyMovementStrategy} that moves one step to greedily minimize Manhattan distance
 * to the hero within a configured sensing radius, falling back to {@link RandomWalkStrategy}
 * otherwise.
 */
public class GreedyChaseStrategy implements EnemyMovementStrategy {
    public static final int DEFAULT_SENSING_RADIUS = 6;

    private final int sensingRadius;
    private final RandomWalkStrategy fallback;

    /**
     * Creates a greedy chase strategy with the default sensing radius of
     * {@value #DEFAULT_SENSING_RADIUS} steps and a default {@link RandomWalkStrategy} fallback.
     */
    public GreedyChaseStrategy() {
        this(DEFAULT_SENSING_RADIUS, new RandomWalkStrategy());
    }

    /**
     * Creates a greedy chase strategy with a custom sensing radius and fallback movement strategy.
     *
     * @param sensingRadius maximum Manhattan distance in grid steps within which the hero is chased
     * @param fallback      non-null {@link RandomWalkStrategy} used when the hero is outside
     *                      {@code sensingRadius}
     * @throws IllegalArgumentException if {@code sensingRadius} is negative
     * @throws NullPointerException     if {@code fallback} is {@code null}
     */
    public GreedyChaseStrategy(int sensingRadius, RandomWalkStrategy fallback) {
        if (sensingRadius < 0) {
            throw new IllegalArgumentException("sensingRadius must be non-negative: " + sensingRadius);
        }
        this.sensingRadius = sensingRadius;
        this.fallback = Objects.requireNonNull(fallback, "fallback must not be null");
    }

    /**
     * Moves one legal step greedily reducing Manhattan distance to the hero when the hero
     * is within {@code sensingRadius}; otherwise delegates to {@link RandomWalkStrategy} (MEDIUM level).
     * Never enters walls, wells, loopholes, or cells occupied by another enemy; stays put if boxed in.
     *
     * @param enemy  enemy to move
     * @param state  current game state
     * @param random deterministic random source used when falling back to random walk
     * @return chosen next {@link Position}, or the enemy's current position if no legal move exists
     */
    @Override
    public Position nextPosition(Enemy enemy, GameState state, RandomSource random) {
        Position current = enemy.getPosition();
        Position heroPos = state.getHero().getPosition();

        if (current.manhattan(heroPos) > sensingRadius) {
            return fallback.nextPosition(enemy, state, random);
        }

        Maze maze = state.getMaze();
        Position best = null;
        int bestDist = Integer.MAX_VALUE;

        for (Direction d : Direction.values()) {
            Position next = current.step(d);
            if (maze.inBounds(next)
                    && maze.cellAt(next).getType().isEnemyPassable()
                    && state.enemyAt(next).isEmpty()) {
                int dist = next.manhattan(heroPos);
                if (dist < bestDist) {
                    bestDist = dist;
                    best = next;
                }
            }
        }

        return best != null ? best : current;
    }

    /**
     * Returns the Manhattan sensing radius within which this strategy chases the hero.
     *
     * @return non-negative sensing radius in grid steps
     */
    public int getSensingRadius() {
        return sensingRadius;
    }
}
