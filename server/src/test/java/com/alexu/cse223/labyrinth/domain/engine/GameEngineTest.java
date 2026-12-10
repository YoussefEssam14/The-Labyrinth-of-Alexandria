package com.alexu.cse223.labyrinth.domain.engine;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.alexu.cse223.labyrinth.domain.creation.CellContentFactory;
import com.alexu.cse223.labyrinth.domain.creation.MazeBuilder;
import com.alexu.cse223.labyrinth.domain.events.GameEndedEvent;
import com.alexu.cse223.labyrinth.domain.events.GameEvent;
import com.alexu.cse223.labyrinth.domain.events.GameEventPublisher;
import com.alexu.cse223.labyrinth.domain.events.GemCollectedEvent;
import com.alexu.cse223.labyrinth.domain.events.HeroMovedEvent;
import com.alexu.cse223.labyrinth.domain.events.LifeLostEvent;
import com.alexu.cse223.labyrinth.domain.events.TeleportedThroughLoopholeEvent;
import com.alexu.cse223.labyrinth.domain.model.Cell;
import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Direction;
import com.alexu.cse223.labyrinth.domain.model.Enemy;
import com.alexu.cse223.labyrinth.domain.model.GameState;
import com.alexu.cse223.labyrinth.domain.model.GameStatus;
import com.alexu.cse223.labyrinth.domain.model.Gem;
import com.alexu.cse223.labyrinth.domain.model.Hero;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.strategy.EnemyMovementStrategy;

@ExtendWith(MockitoExtension.class)
class GameEngineTest {

    private static final String GAME_ID = "game-1";

    @Mock
    private EnemyMovementStrategy strategy;

    @Mock
    private RandomSource random;

    private CellContentFactory factory;
    private GameEventPublisher publisher;
    private GemSpawner noSpawnSpawner;
    private GameEngine engine;

    @BeforeEach
    void setUp() {
        factory = new CellContentFactory();
        publisher = new GameEventPublisher();
        noSpawnSpawner = new GemSpawner(0.0, 3, factory);
        engine = new GameEngine(strategy, noSpawnSpawner, publisher, random);
    }

    @Test
    void constructorRejectsNullArguments() {
        assertThrows(NullPointerException.class,
                () -> new GameEngine(null, noSpawnSpawner, publisher, random));
        assertThrows(NullPointerException.class,
                () -> new GameEngine(strategy, null, publisher, random));
        assertThrows(NullPointerException.class,
                () -> new GameEngine(strategy, noSpawnSpawner, null, random));
        assertThrows(NullPointerException.class,
                () -> new GameEngine(strategy, noSpawnSpawner, publisher, null));
    }

    @Test
    void playTurnRejectsNullArguments() {
        Position entrance = new Position(1, 1);
        Maze maze = buildMaze(8, 8, entrance, List.of(new Position(6, 6)));
        GameState state = new GameState(maze, new Hero(entrance), List.of());

        assertThrows(NullPointerException.class, () -> engine.playTurn(null, state, Direction.RIGHT));
        assertThrows(NullPointerException.class, () -> engine.playTurn(GAME_ID, null, Direction.RIGHT));
        assertThrows(NullPointerException.class, () -> engine.playTurn(GAME_ID, state, null));
    }

    @Test
    void playTurnThrowsIllegalStateWhenGameAlreadyFinished() {
        Position entrance = new Position(1, 1);
        Maze maze = buildMaze(8, 8, entrance, List.of(new Position(6, 6)));
        GameState state = new GameState(maze, new Hero(entrance), List.of());
        state.setStatus(GameStatus.WON);

        assertThrows(IllegalStateException.class, () -> engine.playTurn(GAME_ID, state, Direction.RIGHT));
        assertEquals(0, state.getTurn());
        assertEquals(entrance, state.getHero().getPosition());
    }

    @Test
    void moveIntoWallThrowsIllegalArgumentAndDoesNotAdvanceTurn() {
        Position entrance = new Position(1, 1);
        Maze maze = buildMaze(8, 8, entrance, List.of(new Position(6, 6)));
        GameState state = new GameState(maze, new Hero(entrance), List.of());

        // (0, 1) is an outer border wall
        assertThrows(IllegalArgumentException.class, () -> engine.playTurn(GAME_ID, state, Direction.LEFT));
        assertEquals(0, state.getTurn());
        assertEquals(entrance, state.getHero().getPosition());
    }

    @Test
    void moveOutOfBoundsThrowsIllegalArgumentAndDoesNotAdvanceTurn() {
        Position entrance = new Position(0, 1);
        Maze maze = buildMaze(8, 8, entrance, List.of(new Position(6, 6)));
        GameState state = new GameState(maze, new Hero(entrance), List.of());

        // (-1, 1) is outside [0, 8)
        assertThrows(IllegalArgumentException.class, () -> engine.playTurn(GAME_ID, state, Direction.LEFT));
        assertEquals(0, state.getTurn());
        assertEquals(entrance, state.getHero().getPosition());
    }

    @Test
    void validFloorMoveAdvancesHeroMovesEnemiesAndSpawnsGem() {
        Position entrance = new Position(1, 1);
        Position enemyStart = new Position(4, 4);
        Position enemyNext = new Position(4, 5);
        Maze maze = buildMaze(8, 8, entrance, List.of(new Position(6, 6)));
        Enemy enemy = new Enemy(1, enemyStart);
        GameState state = new GameState(maze, new Hero(entrance), List.of(enemy));

        when(strategy.nextPosition(eq(enemy), eq(state), eq(random))).thenReturn(enemyNext);
        when(random.nextDouble()).thenReturn(0.0);
        when(random.nextInt(anyInt())).thenReturn(0);

        GemSpawner alwaysSpawn = new GemSpawner(1.0, 2, factory);
        GameEngine spawningEngine = new GameEngine(strategy, alwaysSpawn, publisher, random);

        List<GameEvent> events = spawningEngine.playTurn(GAME_ID, state, Direction.RIGHT);

        assertEquals(1, state.getTurn());
        assertEquals(new Position(2, 1), state.getHero().getPosition());
        assertEquals(enemyNext, enemy.getPosition());
        assertEquals(1, state.getGems().size());
        assertEquals(1, events.size());
        HeroMovedEvent moved = assertInstanceOf(HeroMovedEvent.class, events.get(0));
        assertEquals(GAME_ID, moved.gameId());
        assertEquals(1, moved.turn());
        assertEquals(entrance, moved.from());
        assertEquals(new Position(2, 1), moved.to());
    }

    @Test
    void steppingOnGemCollectsItAndGrantsExtraLife() {
        Position entrance = new Position(1, 1);
        Position gemPos = new Position(2, 1);
        Maze maze = buildMaze(8, 8, entrance, List.of(new Position(6, 6)));
        GameState state = new GameState(maze, new Hero(entrance), List.of());
        state.getGems().add(new Gem(1, gemPos));

        List<GameEvent> events = engine.playTurn(GAME_ID, state, Direction.RIGHT);

        assertTrue(state.getGems().isEmpty());
        assertEquals(1, state.getHero().getGemsCollected());
        assertEquals(4, state.getHero().getLives());
        assertEquals(2, events.size());
        assertInstanceOf(HeroMovedEvent.class, events.get(0));
        GemCollectedEvent collected = assertInstanceOf(GemCollectedEvent.class, events.get(1));
        assertEquals(4, collected.livesAfter());
    }

    @Test
    void steppingOnWellRespawnsHeroAtEntranceAndLosesLife() {
        Position entrance = new Position(1, 1);
        Position wellPos = new Position(2, 1);
        Maze maze = new MazeBuilder()
                .size(8, 8)
                .tile(entrance, CellType.ENTRANCE)
                .tile(new Position(6, 6), CellType.EXIT)
                .tile(wellPos, CellType.WELL)
                .build();
        GameState state = new GameState(maze, new Hero(entrance), List.of());

        List<GameEvent> events = engine.playTurn(GAME_ID, state, Direction.RIGHT);

        assertEquals(entrance, state.getHero().getPosition());
        assertEquals(2, state.getHero().getLives());
        assertEquals(GameStatus.IN_PROGRESS, state.getStatus());
        assertEquals(2, events.size());
        assertInstanceOf(HeroMovedEvent.class, events.get(0));
        LifeLostEvent lifeLost = assertInstanceOf(LifeLostEvent.class, events.get(1));
        assertEquals(2, lifeLost.livesRemaining());
    }

    @Test
    void steppingOnWellWithOneLifeEndsGameAsLost() {
        Position entrance = new Position(1, 1);
        Position wellPos = new Position(2, 1);
        Maze maze = new MazeBuilder()
                .size(8, 8)
                .tile(entrance, CellType.ENTRANCE)
                .tile(new Position(6, 6), CellType.EXIT)
                .tile(wellPos, CellType.WELL)
                .build();
        Hero hero = new Hero(entrance);
        hero.loseLife(entrance);
        hero.loseLife(entrance); // 1 life left
        Enemy enemy = new Enemy(1, new Position(5, 5));
        GameState state = new GameState(maze, hero, List.of(enemy));

        List<GameEvent> events = engine.playTurn(GAME_ID, state, Direction.RIGHT);

        assertEquals(0, hero.getLives());
        assertEquals(GameStatus.LOST, state.getStatus());
        assertEquals(3, events.size());
        assertInstanceOf(HeroMovedEvent.class, events.get(0));
        assertInstanceOf(LifeLostEvent.class, events.get(1));
        assertInstanceOf(GameEndedEvent.class, events.get(2));
        verify(strategy, never()).nextPosition(any(), any(), any());
    }

    @Test
    void steppingOnLoopholeTeleportsHeroToPartnerCell() {
        Position entrance = new Position(1, 1);
        Position loopholeA = new Position(2, 1);
        Position loopholeB = new Position(5, 4);
        Maze maze = new MazeBuilder()
                .size(8, 8)
                .tile(entrance, CellType.ENTRANCE)
                .tile(new Position(6, 6), CellType.EXIT)
                .pairLoopholes(loopholeA, loopholeB)
                .build();
        GameState state = new GameState(maze, new Hero(entrance), List.of());

        List<GameEvent> events = engine.playTurn(GAME_ID, state, Direction.RIGHT);

        assertEquals(loopholeB, state.getHero().getPosition());
        assertEquals(2, events.size());
        assertInstanceOf(HeroMovedEvent.class, events.get(0));
        TeleportedThroughLoopholeEvent teleported =
                assertInstanceOf(TeleportedThroughLoopholeEvent.class, events.get(1));
        assertEquals(loopholeA, teleported.from());
        assertEquals(loopholeB, teleported.to());
    }

    @Test
    void steppingOnExitEndsGameAsWonBeforeEnemiesMove() {
        Position entrance = new Position(1, 1);
        Position exit = new Position(2, 1);
        Maze maze = buildMaze(8, 8, entrance, List.of(exit));
        Enemy enemy = new Enemy(1, new Position(5, 5));
        GameState state = new GameState(maze, new Hero(entrance), List.of(enemy));

        List<GameEvent> events = engine.playTurn(GAME_ID, state, Direction.RIGHT);

        assertEquals(GameStatus.WON, state.getStatus());
        assertEquals(2, events.size());
        assertInstanceOf(HeroMovedEvent.class, events.get(0));
        assertInstanceOf(GameEndedEvent.class, events.get(1));
        verify(strategy, never()).nextPosition(any(), any(), any());
    }

    @Test
    void heroSteppingIntoEnemyTriggersCollisionAndRespawnsHero() {
        Position entrance = new Position(1, 1);
        Position enemyPos = new Position(2, 1);
        Position enemyNext = new Position(3, 1);
        Maze maze = buildMaze(8, 8, entrance, List.of(new Position(6, 6)));
        Enemy enemy = new Enemy(1, enemyPos);
        GameState state = new GameState(maze, new Hero(entrance), List.of(enemy));

        when(strategy.nextPosition(eq(enemy), eq(state), eq(random))).thenReturn(enemyNext);

        List<GameEvent> events = engine.playTurn(GAME_ID, state, Direction.RIGHT);

        assertEquals(entrance, state.getHero().getPosition());
        assertEquals(2, state.getHero().getLives());
        assertEquals(GameStatus.IN_PROGRESS, state.getStatus());
        assertEquals(2, events.size());
        assertInstanceOf(HeroMovedEvent.class, events.get(0));
        LifeLostEvent lifeLost = assertInstanceOf(LifeLostEvent.class, events.get(1));
        assertEquals(2, lifeLost.livesRemaining());
    }

    @Test
    void enemySteppingOntoHeroOnLastLifeEndsGameAsLost() {
        Position entrance = new Position(1, 1);
        Position heroDest = new Position(2, 1);
        Maze maze = buildMaze(8, 8, entrance, List.of(new Position(6, 6)));
        Hero hero = new Hero(entrance);
        hero.loseLife(entrance);
        hero.loseLife(entrance); // 1 life left
        Enemy enemy = new Enemy(1, new Position(3, 1));
        GameState state = new GameState(maze, hero, List.of(enemy));

        when(strategy.nextPosition(eq(enemy), eq(state), eq(random))).thenReturn(heroDest);

        List<GameEvent> events = engine.playTurn(GAME_ID, state, Direction.RIGHT);

        assertEquals(0, hero.getLives());
        assertEquals(entrance, hero.getPosition());
        assertEquals(GameStatus.LOST, state.getStatus());
        assertEquals(3, events.size());
        assertInstanceOf(HeroMovedEvent.class, events.get(0));
        assertInstanceOf(LifeLostEvent.class, events.get(1));
        assertInstanceOf(GameEndedEvent.class, events.get(2));
    }

    private static Maze buildMaze(int width, int height, Position entrance, List<Position> exits) {
        Cell[][] cells = new Cell[height][width];
        for (int y = 0; y < height; y++) {
            for (int x = 0; x < width; x++) {
                boolean border = (x == 0 || y == 0 || x == width - 1 || y == height - 1);
                cells[y][x] = new Cell(border ? CellType.WALL : CellType.FLOOR);
            }
        }
        cells[entrance.getY()][entrance.getX()] = new Cell(CellType.ENTRANCE);
        for (Position exit : exits) {
            cells[exit.getY()][exit.getX()] = new Cell(CellType.EXIT);
        }
        return new Maze(width, height, cells, entrance, exits);
    }
}