package com.alexu.cse223.labyrinth.domain.model;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;

import com.alexu.cse223.labyrinth.domain.creation.MazeBuilder;

class MazeTest {

    @Test
    void constructorRejectsOutOfRangeDimensionsAndMissingExits() {
        Cell[][] cells = new Cell[8][8];
        Position entrance = new Position(0, 0);
        List<Position> exits = List.of(new Position(7, 7));

        assertThrows(IllegalArgumentException.class, () -> new Maze(7, 8, cells, entrance, exits));
        assertThrows(IllegalArgumentException.class, () -> new Maze(41, 8, cells, entrance, exits));
        assertThrows(IllegalArgumentException.class, () -> new Maze(8, 7, cells, entrance, exits));
        assertThrows(IllegalArgumentException.class, () -> new Maze(8, 41, cells, entrance, exits));
        assertThrows(IllegalArgumentException.class, () -> new Maze(8, 8, cells, entrance, null));
        assertThrows(IllegalArgumentException.class, () -> new Maze(8, 8, cells, entrance, List.of()));
    }

    @Test
    void inBoundsAndCellAtEnforceGridBoundaries() {
        Position entrance = new Position(0, 0);
        Position exit = new Position(7, 7);
        Position wall = new Position(3, 2);
        Maze maze = new MazeBuilder()
                .size(8, 8)
                .tile(entrance, CellType.ENTRANCE)
                .tile(exit, CellType.EXIT)
                .tile(wall, CellType.WALL)
                .build();

        assertTrue(maze.inBounds(new Position(0, 0)));
        assertTrue(maze.inBounds(new Position(7, 7)));
        assertFalse(maze.inBounds(new Position(-1, 0)));
        assertFalse(maze.inBounds(new Position(8, 0)));
        assertFalse(maze.inBounds(new Position(0, -1)));
        assertFalse(maze.inBounds(new Position(0, 8)));

        assertEquals(CellType.WALL, maze.cellAt(wall).getType());
        assertThrows(IndexOutOfBoundsException.class, () -> maze.cellAt(new Position(8, 0)));
    }

    @Test
    void nearestExitReturnsClosestByManhattanDistance() {
        Position exitA = new Position(7, 0);
        Position exitB = new Position(7, 7);
        Maze maze = new MazeBuilder()
                .size(8, 8)
                .tile(new Position(0, 0), CellType.ENTRANCE)
                .tile(exitA, CellType.EXIT)
                .tile(exitB, CellType.EXIT)
                .build();

        assertEquals(exitA, maze.nearestExit(new Position(6, 1)));
        assertEquals(exitB, maze.nearestExit(new Position(6, 6)));
    }

    @Test
    void freeFloorExcludesNonFloorTilesAndTakenPositions() {
        Position entrance = new Position(0, 0);
        Position exit = new Position(7, 7);
        Position takenFloor = new Position(1, 1);
        Position wall = new Position(2, 2);

        Maze maze = new MazeBuilder()
                .size(8, 8)
                .tile(entrance, CellType.ENTRANCE)
                .tile(exit, CellType.EXIT)
                .tile(wall, CellType.WALL)
                .build();

        List<Position> free = maze.freeFloor(Set.of(takenFloor));

        // 64 total - 1 entrance - 1 exit - 1 wall - 1 taken = 60
        assertEquals(60, free.size());
        assertFalse(free.contains(entrance));
        assertFalse(free.contains(exit));
        assertFalse(free.contains(wall));
        assertFalse(free.contains(takenFloor));
        assertThrows(UnsupportedOperationException.class, () -> free.add(new Position(0, 1)));
    }
}
