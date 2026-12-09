package com.alexu.cse223.labyrinth.facade;

import static org.junit.jupiter.api.Assertions.*;

import java.util.ArrayList;
import java.util.List;
import java.util.NoSuchElementException;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.alexu.cse223.labyrinth.adapter.MazeSource;
import com.alexu.cse223.labyrinth.domain.creation.GameConfig;
import com.alexu.cse223.labyrinth.domain.creation.MazeBuilder;
import com.alexu.cse223.labyrinth.domain.events.HudSnapshot;
import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Direction;
import com.alexu.cse223.labyrinth.domain.model.GameStatus;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.MazeSummary;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.strategy.LevelRegistry;
import com.alexu.cse223.labyrinth.repository.GameRegistry;

class GameFacadeTest {
    private static final int TEST_MAZE_ID = 1;
    private static final Position ENTRANCE = new Position(1, 1);
    private static final Position EXIT = new Position(6, 6);

    private GameRegistry registry;
    private GameFacade facade;
    private final List<String> createdGameIds = new ArrayList<>();

    @BeforeEach
    void setUp() {
        registry = GameRegistry.getInstance();
        registry.registerMaze(new StubMazeSource(TEST_MAZE_ID, "Test Labyrinth", buildTestMaze()));
        facade = new GameFacade(registry, new LevelRegistry());
    }

    @AfterEach
    void tearDown() {
        for (String gameId : createdGameIds) {
            facade.deleteGame(gameId);
        }
        createdGameIds.clear();
    }

    @Test
    void constructorRejectsNullDependencies() {
        LevelRegistry levels = new LevelRegistry();
        assertThrows(NullPointerException.class, () -> new GameFacade(null, levels));
        assertThrows(NullPointerException.class, () -> new GameFacade(registry, null));
    }

    @Test
    void listMazesReturnsRegisteredSummaries() {
        List<MazeSummary> mazes = facade.listMazes();

        MazeSummary summary = mazes.stream()
                .filter(m -> m.getId() == TEST_MAZE_ID)
                .findFirst()
                .orElseThrow();

        assertEquals("Test Labyrinth", summary.getName());
        assertEquals(8, summary.getWidth());
        assertEquals(8, summary.getHeight());
        assertThrows(UnsupportedOperationException.class, () -> mazes.add(summary));
    }

    @Test
    void getMazeReturnsMazeOrThrowsIfNotFound() {
        Maze maze = facade.getMaze(TEST_MAZE_ID);
        assertEquals(8, maze.getWidth());
        assertEquals(8, maze.getHeight());

        assertThrows(NoSuchElementException.class, () -> facade.getMaze(99999));
    }

    @Test
    void startGameCreatesAndPersistsInitialSession() {
        GameSnapshot snapshot = startTrackedGame(defaultConfig(TEST_MAZE_ID, "EASY"));

        assertNotNull(snapshot.getGameId());
        assertEquals("EASY", snapshot.getLevelId());
        assertEquals(GameStatus.IN_PROGRESS, snapshot.getStatus());
        assertEquals(0, snapshot.getTurn());
        assertEquals(ENTRANCE, snapshot.getHeroPosition());
        assertEquals(2, snapshot.getEnemies().size());
        assertNull(snapshot.getScore());
    }

    @Test
    void startGameValidatesConfigMazeAndLevel() {
        assertThrows(NullPointerException.class, () -> facade.startGame(null));
        assertThrows(NoSuchElementException.class, () -> facade.startGame(defaultConfig(99999, "EASY")));
        assertThrows(IllegalArgumentException.class, () -> facade.startGame(defaultConfig(TEST_MAZE_ID, "INVALID")));
    }

    @Test
    void getGameAndGetHudReturnCurrentSessionState() {
        GameSnapshot started = startTrackedGame(defaultConfig(TEST_MAZE_ID, "MEDIUM"));

        GameSnapshot fetched = facade.getGame(started.getGameId());
        HudSnapshot hud = facade.getHud(started.getGameId());

        assertEquals(started.getGameId(), fetched.getGameId());
        assertEquals(started.getHeroPosition(), fetched.getHeroPosition());
        assertNotNull(hud);

        assertThrows(NoSuchElementException.class, () -> facade.getGame("missing-id"));
        assertThrows(NoSuchElementException.class, () -> facade.getHud("missing-id"));
    }

    @Test
    void moveExecutesTurnBeforeCapturingSnapshot() {
        GameSnapshot initial = startTrackedGame(defaultConfig(TEST_MAZE_ID, "EASY"));

        TurnOutcome outcome = facade.move(initial.getGameId(), Direction.RIGHT);
        GameSnapshot afterMove = outcome.getSnapshot();

        assertEquals(1, afterMove.getTurn());
        assertEquals(new Position(2, 1), afterMove.getHeroPosition());
        assertNotNull(outcome.getEvents());

        assertThrows(NoSuchElementException.class, () -> facade.move("missing-id", Direction.RIGHT));
    }

    @Test
    void restartCreatesFreshSessionAndDeletesPreviousOne() {
        GameSnapshot original = startTrackedGame(defaultConfig(TEST_MAZE_ID, "HARD"));
        String oldId = original.getGameId();
        facade.move(oldId, Direction.RIGHT);

        GameSnapshot restarted = facade.restart(oldId);
        createdGameIds.add(restarted.getGameId());

        assertNotEquals(oldId, restarted.getGameId());
        assertEquals(0, restarted.getTurn());
        assertEquals(ENTRANCE, restarted.getHeroPosition());
        assertEquals("HARD", restarted.getLevelId());
        assertThrows(NoSuchElementException.class, () -> facade.getGame(oldId));

        assertThrows(NoSuchElementException.class, () -> facade.restart("missing-id"));
    }

    @Test
    void deleteGameRemovesSessionFromRegistry() {
        GameSnapshot started = startTrackedGame(defaultConfig(TEST_MAZE_ID, "EASY"));
        String gameId = started.getGameId();

        facade.deleteGame(gameId);

        assertThrows(NoSuchElementException.class, () -> facade.getGame(gameId));
    }

    private GameSnapshot startTrackedGame(GameConfig config) {
        GameSnapshot snapshot = facade.startGame(config);
        createdGameIds.add(snapshot.getGameId());
        return snapshot;
    }

    private static GameConfig defaultConfig(int mazeId, String levelId) {
        GameConfig config = new GameConfig();
        config.setPlayerName("Tester");
        config.setMazeId(mazeId);
        config.setLevelId(levelId);
        config.setSeed(42L);
        return config;
    }

    private static Maze buildTestMaze() {
        MazeBuilder builder = new MazeBuilder().size(8, 8);
        for (int i = 0; i < 8; i++) {
            builder.tile(new Position(i, 0), CellType.WALL);
            builder.tile(new Position(i, 7), CellType.WALL);
            builder.tile(new Position(0, i), CellType.WALL);
            builder.tile(new Position(7, i), CellType.WALL);
        }
        return builder
                .tile(ENTRANCE, CellType.ENTRANCE)
                .tile(EXIT, CellType.EXIT)
                .build();
    }

    private static final class StubMazeSource implements MazeSource {
        private final int id;
        private final String name;
        private final Maze maze;

        private StubMazeSource(int id, String name, Maze maze) {
            this.id = id;
            this.name = name;
            this.maze = maze;
        }

        @Override
        public int id() {
            return id;
        }

        @Override
        public MazeSummary metadata() {
            return new MazeSummary(id, name, maze.getWidth(), maze.getHeight());
        }

        @Override
        public Maze load() {
            return maze;
        }
    }
}