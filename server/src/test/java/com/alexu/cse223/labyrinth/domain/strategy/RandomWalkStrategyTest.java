package com.alexu.cse223.labyrinth.domain.strategy;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.alexu.cse223.labyrinth.domain.creation.MazeBuilder;
import com.alexu.cse223.labyrinth.domain.engine.SeededRandomSource;
import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Enemy;
import com.alexu.cse223.labyrinth.domain.model.GameState;
import com.alexu.cse223.labyrinth.domain.model.Hero;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;

class RandomWalkStrategyTest {

    @Test
    void picksLegalNeighborDeterministicallyOnSeededMaze() {
        Maze maze = new MazeBuilder()
                .size(8, 8)
                .tile(new Position(0, 0), CellType.ENTRANCE)
                .tile(new Position(7, 7), CellType.EXIT)
                .build();
        Enemy e1 = new Enemy(1, new Position(3, 3));
        Enemy e2 = new Enemy(1, new Position(3, 3));
        GameState s1 = new GameState(maze, new Hero(maze.getEntrance()), List.of(e1));
        GameState s2 = new GameState(maze, new Hero(maze.getEntrance()), List.of(e2));

        RandomWalkStrategy strategy = new RandomWalkStrategy();
        Position p1 = strategy.nextPosition(e1, s1, new SeededRandomSource(42L));
        Position p2 = strategy.nextPosition(e2, s2, new SeededRandomSource(42L));

        assertEquals(p1, p2);
        assertEquals(1, e1.getPosition().manhattan(p1));
        assertTrue(maze.inBounds(p1));
        assertTrue(maze.cellAt(p1).getType().isEnemyPassable());
    }

    @Test
    void avoidsWallsWellsLoopholesAndOtherEnemies() {
        Position enemyPos = new Position(2, 2);
        Position blockerPos = new Position(1, 2);
        Position onlyLegal = new Position(3, 2);

        Maze maze = new MazeBuilder()
                .size(8, 8)
                .tile(new Position(0, 0), CellType.ENTRANCE)
                .tile(new Position(7, 7), CellType.EXIT)
                .tile(new Position(2, 1), CellType.WALL)
                .tile(new Position(2, 3), CellType.WELL)
                .pairLoopholes(new Position(6, 5), new Position(6, 6))
                .build();
        Enemy mover = new Enemy(1, enemyPos);
        Enemy blocker = new Enemy(2, blockerPos);
        GameState state = new GameState(maze, new Hero(maze.getEntrance()), List.of(mover, blocker));

        Position next = new RandomWalkStrategy().nextPosition(mover, state, new SeededRandomSource(7L));
        assertEquals(onlyLegal, next);

        // Also verify loopholes are avoided when blocking the only remaining path
        Maze loopholeMaze = new MazeBuilder()
                .size(8, 8)
                .tile(new Position(0, 0), CellType.ENTRANCE)
                .tile(new Position(7, 7), CellType.EXIT)
                .tile(new Position(2, 1), CellType.WALL)
                .tile(new Position(1, 2), CellType.WALL)
                .pairLoopholes(new Position(2, 3), new Position(6, 6))
                .build();
        GameState loopholeState = new GameState(loopholeMaze, new Hero(loopholeMaze.getEntrance()), List.of(mover));
        assertEquals(onlyLegal,
                new RandomWalkStrategy().nextPosition(mover, loopholeState, new SeededRandomSource(7L)));
    }

    @Test
    void staysPutWhenBoxedIn() {
        // Surround (3, 3) on all 4 sides with walls, a well, and another enemy
        Position boxedPos = new Position(3, 3);
        Maze boxedMaze = new MazeBuilder()
                .size(8, 8)
                .tile(new Position(0, 0), CellType.ENTRANCE)
                .tile(new Position(7, 7), CellType.EXIT)
                .tile(new Position(3, 2), CellType.WALL)
                .tile(new Position(3, 4), CellType.WALL)
                .tile(new Position(2, 3), CellType.WELL)
                .build();
        Enemy boxed = new Enemy(1, boxedPos);
        Enemy neighborEnemy = new Enemy(2, new Position(4, 3));
        GameState state = new GameState(boxedMaze, new Hero(boxedMaze.getEntrance()), List.of(boxed, neighborEnemy));

        Position next = new RandomWalkStrategy().nextPosition(boxed, state, new SeededRandomSource(1L));
        assertEquals(boxedPos, next);
    }
}
