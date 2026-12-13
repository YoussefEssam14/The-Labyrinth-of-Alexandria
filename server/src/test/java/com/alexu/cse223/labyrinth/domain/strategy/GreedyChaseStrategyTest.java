package com.alexu.cse223.labyrinth.domain.strategy;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.alexu.cse223.labyrinth.domain.creation.MazeBuilder;
import com.alexu.cse223.labyrinth.domain.engine.RandomSource;
import com.alexu.cse223.labyrinth.domain.engine.SeededRandomSource;
import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Enemy;
import com.alexu.cse223.labyrinth.domain.model.GameState;
import com.alexu.cse223.labyrinth.domain.model.Hero;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;

class GreedyChaseStrategyTest {

    @Test
    void defaultConstructorUsesDefaultSensingRadiusAndRejectsInvalidArgs() {
        GreedyChaseStrategy defaultStrategy = new GreedyChaseStrategy();
        assertEquals(GreedyChaseStrategy.DEFAULT_SENSING_RADIUS, defaultStrategy.getSensingRadius());

        assertThrows(IllegalArgumentException.class,
                () -> new GreedyChaseStrategy(-1, new RandomWalkStrategy()));
        assertThrows(NullPointerException.class,
                () -> new GreedyChaseStrategy(4, null));
    }

    @Test
    void chasesHeroByReducingManhattanDistanceWhenWithinSensingRadius() {
        Maze maze = new MazeBuilder()
                .size(8, 8)
                .tile(new Position(1, 1), CellType.ENTRANCE)
                .tile(new Position(7, 7), CellType.EXIT)
                .build();
        Enemy enemy = new Enemy(1, new Position(4, 1));
        GameState state = new GameState(maze, new Hero(maze.getEntrance()), List.of(enemy));

        GreedyChaseStrategy strategy = new GreedyChaseStrategy(5, new RandomWalkStrategy());
        Position next = strategy.nextPosition(enemy, state, new SeededRandomSource(1L));

        assertTrue(next.manhattan(maze.getEntrance()) < enemy.getPosition().manhattan(maze.getEntrance()));
        assertEquals(new Position(3, 1), next);
    }

    @Test
    void fallsBackToRandomWalkWhenHeroOutsideSensingRadius() {
        Maze maze = new MazeBuilder()
                .size(8, 8)
                .tile(new Position(0, 0), CellType.ENTRANCE)
                .tile(new Position(7, 7), CellType.EXIT)
                .build();
        Enemy enemy = new Enemy(1, new Position(6, 6));
        GameState state = new GameState(maze, new Hero(maze.getEntrance()), List.of(enemy));
        RandomSource random = new SeededRandomSource(5L);

        Position fallbackChoice = new Position(6, 5);
        boolean[] called = { false };
        RandomWalkStrategy fallback = new RandomWalkStrategy() {
            @Override
            public Position nextPosition(Enemy e, GameState s, RandomSource r) {
                called[0] = true;
                return fallbackChoice;
            }
        };

        GreedyChaseStrategy strategy = new GreedyChaseStrategy(3, fallback);
        Position next = strategy.nextPosition(enemy, state, random);

        assertEquals(fallbackChoice, next);
        assertTrue(called[0]);
    }

    @Test
    void avoidsWallsWellsLoopholesAndOtherEnemiesWhenChasingAndStaysPutIfBoxedIn() {
        Position enemyPos = new Position(3, 2);
        Maze maze = new MazeBuilder()
                .size(8, 8)
                .tile(new Position(1, 2), CellType.ENTRANCE)
                .tile(new Position(7, 7), CellType.EXIT)
                .tile(new Position(2, 2), CellType.WALL) // blocks direct left step toward hero
                .tile(new Position(3, 1), CellType.WELL)
                .pairLoopholes(new Position(3, 3), new Position(6, 6))
                .build();
        Enemy enemy = new Enemy(1, enemyPos);
        GameState state = new GameState(maze, new Hero(maze.getEntrance()), List.of(enemy));

        GreedyChaseStrategy strategy = new GreedyChaseStrategy(5, new RandomWalkStrategy());
        // Only legal step is RIGHT (4, 2) even though it increases distance
        assertEquals(new Position(4, 2), strategy.nextPosition(enemy, state, new SeededRandomSource(1L)));

        // Block (4, 2) with another enemy -> boxed in -> stays put
        Enemy blocker = new Enemy(2, new Position(4, 2));
        GameState boxedState = new GameState(maze, new Hero(maze.getEntrance()), List.of(enemy, blocker));
        assertEquals(enemyPos, strategy.nextPosition(enemy, boxedState, new SeededRandomSource(1L)));
    }
}
