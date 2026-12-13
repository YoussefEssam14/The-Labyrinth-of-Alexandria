package com.alexu.cse223.labyrinth.domain.strategy;

import java.util.ArrayList;
import java.util.List;

import com.alexu.cse223.labyrinth.domain.engine.RandomSource;
import com.alexu.cse223.labyrinth.domain.model.Direction;
import com.alexu.cse223.labyrinth.domain.model.Enemy;
import com.alexu.cse223.labyrinth.domain.model.GameState;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * {@link EnemyMovementStrategy} that selects a legal neighboring tile uniformly at random,
 * keeping the enemy stationary if boxed in.
 */
public class RandomWalkStrategy implements EnemyMovementStrategy {

    /**
     * Picks one legal neighbouring cell uniformly at random (EASY level).
     * A neighbour is legal if it is inside the maze, enemy-passable (not a wall,
     * well or loophole) and not occupied by another enemy. If no neighbour is
     * legal, the enemy stays where it is.
     *
     * @param enemy  enemy to move
     * @param state  current game state
     * @param random deterministic random source used to choose the neighbour
     * @return the chosen neighbouring {@link Position}, or the enemy's current
     *         position if it is boxed in
     */
    @Override
    public Position nextPosition(Enemy enemy, GameState state, RandomSource random) {
        Maze maze = state.getMaze();
        List<Position> legal = new ArrayList<>();

        for (Direction d : Direction.values()) {
            Position next = enemy.getPosition().step(d);
            if (maze.inBounds(next)
                    && maze.cellAt(next).getType().isEnemyPassable()
                    && state.enemyAt(next).isEmpty()) {
                legal.add(next);
            }
        }

        if (legal.isEmpty()) {
            return enemy.getPosition();
        }
        return legal.get(random.nextInt(legal.size()));
    }
}
