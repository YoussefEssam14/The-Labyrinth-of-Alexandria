package com.alexu.cse223.labyrinth.domain.engine;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.alexu.cse223.labyrinth.domain.creation.CellContentFactory;
import com.alexu.cse223.labyrinth.domain.creation.DefaultCellContentFactory;
import com.alexu.cse223.labyrinth.domain.model.Cell;
import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Enemy;
import com.alexu.cse223.labyrinth.domain.model.GameState;
import com.alexu.cse223.labyrinth.domain.model.Gem;
import com.alexu.cse223.labyrinth.domain.model.Hero;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;

@ExtendWith(MockitoExtension.class)
class GemSpawnerTest {

    @Mock
    private RandomSource random;

    @Test
    void constructorValidatesArguments() {
        CellContentFactory factory = new DefaultCellContentFactory();

        assertThrows(NullPointerException.class, () -> new GemSpawner(0.5, 3, null));
        assertThrows(IllegalArgumentException.class, () -> new GemSpawner(-0.1, 3, factory));
        assertThrows(IllegalArgumentException.class, () -> new GemSpawner(1.1, 3, factory));
        assertThrows(IllegalArgumentException.class, () -> new GemSpawner(Double.NaN, 3, factory));
        assertThrows(IllegalArgumentException.class, () -> new GemSpawner(0.5, -1, factory));
    }

    @Test
    void maybeSpawnRejectsNullArguments() {
        CellContentFactory factory = new DefaultCellContentFactory();
        GemSpawner spawner = new GemSpawner(0.5, 3, factory);
        GameState state = createState(
                createMazeWithFloors(new Position(0, 0), List.of(new Position(1, 0))),
                new Position(1, 0),
                List.of(),
                List.of());

        assertThrows(NullPointerException.class, () -> spawner.maybeSpawn(null, random));
        assertThrows(NullPointerException.class, () -> spawner.maybeSpawn(state, null));
    }

    @Test
    void maybeSpawnReturnsEmptyWhenAtMaxGemsCap() {
        CellContentFactory factory = new DefaultCellContentFactory();
        Position entrance = new Position(0, 0);
        Position heroPos = new Position(1, 0);
        Maze maze = createMazeWithFloors(entrance, List.of(heroPos, new Position(2, 0), new Position(3, 0)));

        List<Gem> activeGems = List.of(
                factory.createGem(new Position(2, 0)),
                factory.createGem(new Position(3, 0)));
        GameState state = createState(maze, heroPos, List.of(), activeGems);

        GemSpawner spawner = new GemSpawner(1.0, 2, factory);
        Optional<Gem> result = spawner.maybeSpawn(state, random);

        assertTrue(result.isEmpty());
        assertEquals(2, state.getGems().size());
        verify(random, never()).nextDouble();
    }

    @Test
    void maybeSpawnReturnsEmptyWhenProbabilityRollFails() {
        CellContentFactory factory = new DefaultCellContentFactory();
        Position entrance = new Position(0, 0);
        Position heroPos = new Position(1, 0);
        Maze maze = createMazeWithFloors(entrance, List.of(heroPos, new Position(2, 0)));
        GameState state = createState(maze, heroPos, List.of(), List.of());

        when(random.nextDouble()).thenReturn(0.30);

        GemSpawner spawner = new GemSpawner(0.30, 3, factory);
        Optional<Gem> result = spawner.maybeSpawn(state, random);

        assertTrue(result.isEmpty());
        assertTrue(state.getGems().isEmpty());
        verify(random, never()).nextInt(anyInt());
    }

    @Test
    void maybeSpawnReturnsEmptyWhenNoFreeFloorCellsExist() {
        CellContentFactory factory = new DefaultCellContentFactory();
        Position entrance = new Position(0, 0);
        Position heroPos = new Position(1, 0);
        Maze maze = createMazeWithFloors(entrance, List.of(heroPos));
        GameState state = createState(maze, heroPos, List.of(), List.of());

        when(random.nextDouble()).thenReturn(0.10);

        GemSpawner spawner = new GemSpawner(0.50, 3, factory);
        Optional<Gem> result = spawner.maybeSpawn(state, random);

        assertTrue(result.isEmpty());
        assertTrue(state.getGems().isEmpty());
        verify(random, never()).nextInt(anyInt());
    }

    @Test
    void maybeSpawnCreatesAndAddsGemOnUnoccupiedFloorCell() {
        CellContentFactory factory = new DefaultCellContentFactory();
        Position entrance = new Position(0, 0);
        Position heroPos = new Position(1, 0);
        Position enemyPos = new Position(2, 0);
        Position existingGemPos = new Position(3, 0);
        Position freeA = new Position(4, 0);
        Position freeB = new Position(5, 0);

        Maze maze = createMazeWithFloors(
                entrance,
                List.of(heroPos, enemyPos, existingGemPos, freeA, freeB));

        List<Gem> gems = List.of(factory.createGem(existingGemPos));
        List<Enemy> enemies = List.of(new Enemy(1, enemyPos));
        GameState state = createState(maze, heroPos, enemies, gems);

        when(random.nextDouble()).thenReturn(0.25);
        when(random.nextInt(2)).thenReturn(1);

        GemSpawner spawner = new GemSpawner(0.50, 3, factory);
        Optional<Gem> result = spawner.maybeSpawn(state, random);

        assertTrue(result.isPresent());
        assertEquals(freeB, result.get().getPosition());
        assertEquals(2, state.getGems().size());
        assertSame(result.get(), state.getGems().get(1));
    }

    private GameState createState(Maze maze, Position heroPos, List<Enemy> enemies, List<Gem> gems) {
        Hero hero = new Hero(heroPos);
        GameState state = new GameState(maze, hero, enemies);
        state.getGems().addAll(gems);
        return state;
    }

    private Maze createMazeWithFloors(Position entrance, List<Position> floorPositions) {
        int size = Maze.MIN_DIMENSION;
        Cell[][] grid = new Cell[size][size];
        for (int y = 0; y < size; y++) {
            for (int x = 0; x < size; x++) {
                grid[y][x] = new Cell(CellType.LOOPHOLE);
            }
        }
        grid[entrance.getY()][entrance.getX()] = new Cell(CellType.ENTRANCE);
        for (Position p : floorPositions) {
            grid[p.getY()][p.getX()] = new Cell(CellType.FLOOR);
        }
        return new Maze(size, size, grid, entrance, List.of(new Position(size - 1, size - 1)));
    }
}