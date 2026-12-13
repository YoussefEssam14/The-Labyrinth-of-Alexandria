package com.alexu.cse223.labyrinth.domain.strategy;

import static org.junit.jupiter.api.Assertions.assertEquals;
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

class ShortestPathChaseStrategyTest {

        @Test
        void navigatesAroundWallBarrierUsingBfs() {
                // Hero at (1, 2), enemy at (3, 2), wall barrier at x=2 for y=1..4
                // Shortest path around wall goes UP via (3, 1) -> (3, 0) -> (2, 0) -> (1, 0) ->
                // ...
                // vs DOWN via (3, 3) -> (3, 4) -> (3, 5) -> (2, 5) -> ...
                Maze maze = new MazeBuilder()
                                .size(8, 8)
                                .tile(new Position(1, 2), CellType.ENTRANCE)
                                .tile(new Position(7, 7), CellType.EXIT)
                                .tile(new Position(2, 1), CellType.WALL)
                                .tile(new Position(2, 2), CellType.WALL)
                                .tile(new Position(2, 3), CellType.WALL)
                                .tile(new Position(2, 4), CellType.WALL)
                                .build();
                Enemy enemy = new Enemy(1, new Position(3, 2));
                GameState state = new GameState(maze, new Hero(maze.getEntrance()), List.of(enemy));

                Position next = new ShortestPathChaseStrategy()
                                .nextPosition(enemy, state, new SeededRandomSource(1L));

                assertEquals(new Position(3, 1), next);
        }

        @Test
        void avoidsWellsLoopholesAndOtherEnemiesInBfs() {
                // Hero at (1, 2), enemy at (3, 2)
                // Direct cell (2, 2) is a WELL; (3, 1) has a LOOPHOLE; (3, 3) has another enemy
                // So BFS must route RIGHT to (4, 2) to go around!
                Maze maze = new MazeBuilder()
                                .size(8, 8)
                                .tile(new Position(1, 2), CellType.ENTRANCE)
                                .tile(new Position(7, 7), CellType.EXIT)
                                .tile(new Position(2, 2), CellType.WELL)
                                .pairLoopholes(new Position(3, 1), new Position(6, 6))
                                .build();
                Enemy mover = new Enemy(1, new Position(3, 2));
                Enemy blocker = new Enemy(2, new Position(3, 3));
                GameState state = new GameState(maze, new Hero(maze.getEntrance()), List.of(mover, blocker));

                Position next = new ShortestPathChaseStrategy()
                                .nextPosition(mover, state, new SeededRandomSource(1L));

                assertEquals(new Position(4, 2), next);
        }

        @Test
        void fallsBackToRandomWalkWhenAlreadyAtHeroOrUnreachable() {
                Maze openMaze = new MazeBuilder()
                                .size(8, 8)
                                .tile(new Position(1, 1), CellType.ENTRANCE)
                                .tile(new Position(7, 7), CellType.EXIT)
                                .build();
                Position samePos = new Position(1, 1);
                Enemy atHero = new Enemy(1, samePos);
                GameState sameState = new GameState(openMaze, new Hero(samePos), List.of(atHero));
                RandomSource random = new SeededRandomSource(1L);

                boolean[] called = {false, false};

                Position fallbackChoice1 = new Position(1, 2);
                RandomWalkStrategy fallback1 = new RandomWalkStrategy() {
                        @Override
                        public Position nextPosition(Enemy e, GameState s, RandomSource r) {
                                called[0] = true;
                                return fallbackChoice1;
                        }
                };

                ShortestPathChaseStrategy strategy = new ShortestPathChaseStrategy(fallback1);
                assertEquals(fallbackChoice1, strategy.nextPosition(atHero, sameState, random));


                Maze mazeWithLoophole = new MazeBuilder()
                                .size(8, 8)
                                .tile(new Position(0, 0), CellType.ENTRANCE)
                                .tile(new Position(7, 7), CellType.EXIT)
                                .pairLoopholes(new Position(2, 2), new Position(5, 5))
                                .build();
                Hero heroOnLoophole = new Hero(new Position(2, 2));
                Position enemyPos = new Position(4, 4);
                Enemy enemy = new Enemy(1, enemyPos);
                GameState unreachableState = new GameState(mazeWithLoophole, heroOnLoophole, List.of(enemy));

                Position fallbackChoice2 = new Position(4, 3);
                RandomWalkStrategy fallback2 = new RandomWalkStrategy() {
                        @Override
                        public Position nextPosition(Enemy e, GameState s, RandomSource r) {
                                called[1] = true;
                                return fallbackChoice2;
                        }
                };

                strategy = new ShortestPathChaseStrategy(fallback2);
                assertEquals(fallbackChoice2, strategy.nextPosition(enemy, unreachableState, new SeededRandomSource(1L)));

                assertTrue(called[0]);
                assertTrue(called[1]);
        }
}
