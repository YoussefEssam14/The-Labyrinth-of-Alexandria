package com.alexu.cse223.labyrinth.domain.model;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.alexu.cse223.labyrinth.domain.creation.MazeBuilder;

class GameStateTest {

    private Maze simpleMaze() {
        return new MazeBuilder()
                .size(8, 8)
                .tile(new Position(0, 0), CellType.ENTRANCE)
                .tile(new Position(7, 7), CellType.EXIT)
                .build();
    }

    @Test
    void constructorStartsInProgressAtTurnZeroWithNoGems() {
        Maze maze = simpleMaze();
        Hero hero = new Hero(maze.getEntrance());
        Enemy enemy = new Enemy(1, new Position(3, 3));

        GameState state = new GameState(maze, hero, List.of(enemy));

        assertEquals(GameStatus.IN_PROGRESS, state.getStatus());
        assertEquals(0, state.getTurn());
        assertTrue(state.getGems().isEmpty());
        assertEquals(1, state.getEnemies().size());
        assertNotNull(state.getStartedAt());
    }

    @Test
    void enemyAtAndGemAtFindEntitiesByPosition() {
        Maze maze = simpleMaze();
        Position enemyPos = new Position(4, 2);
        Position gemPos = new Position(2, 5);
        Enemy enemy = new Enemy(1, enemyPos);
        Gem gem = new Gem(1, gemPos);

        GameState state = new GameState(maze, new Hero(maze.getEntrance()), List.of(enemy));
        state.getGems().add(gem);

        assertTrue(state.enemyAt(enemyPos).isPresent());
        assertEquals(1, state.enemyAt(enemyPos).get().getId());
        assertTrue(state.enemyAt(new Position(1, 1)).isEmpty());

        assertTrue(state.gemAt(gemPos).isPresent());
        assertEquals(1, state.gemAt(gemPos).get().getId());
        assertTrue(state.gemAt(new Position(1, 1)).isEmpty());
    }

    @Test
    void incrementTurnAndScoreReflectCurrentProgress() {
        Maze maze = simpleMaze();
        Hero hero = new Hero(maze.getEntrance());
        GameState state = new GameState(maze, hero, List.of());

        state.incrementTurn();
        state.incrementTurn();
        hero.collectGem();
        state.setStatus(GameStatus.WON);

        Score score = state.score();
        assertEquals(2, score.getTurns());
        assertEquals(1, score.getGemsCollected());
        assertEquals(4, score.getLivesRemaining());
        assertNotNull(score.getElapsed());
        assertFalseOrNonNegative(score.getElapsed().isNegative());
    }

    private void assertFalseOrNonNegative(boolean isNegative) {
        assertEquals(false, isNegative);
    }
}
