package com.alexu.cse223.labyrinth.domain.creation;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.alexu.cse223.labyrinth.domain.model.Cell;
import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;

class MazeValidatorTest {

    private Cell[][] floorGrid(int width, int height) {
        Cell[][] grid = new Cell[height][width];
        for (int y = 0; y < height; y++) {
            for (int x = 0; x < width; x++) {
                grid[y][x] = new Cell(CellType.FLOOR);
            }
        }
        return grid;
    }

    @Test
    void rejectsNullMaze() {
        assertThrows(NullPointerException.class, () -> MazeValidator.validate(null));
    }

    @Test
    void acceptsValidMaze() {
        Maze maze = new MazeBuilder()
                .size(8, 8)
                .tile(new Position(0, 0), CellType.ENTRANCE)
                .tile(new Position(7, 7), CellType.EXIT)
                .build();

        assertDoesNotThrow(() -> MazeValidator.validate(maze));
    }

    @Test
    void rejectsMissingOrDuplicateEntrance() {
        Cell[][] noEntrance = floorGrid(8, 8);
        noEntrance[7][7] = new Cell(CellType.EXIT);
        Maze missingMaze = new Maze(8, 8, noEntrance, null, List.of(new Position(7, 7)));
        assertThrows(IllegalArgumentException.class, () -> MazeValidator.validate(missingMaze));

        Cell[][] twoEntrances = floorGrid(8, 8);
        twoEntrances[0][0] = new Cell(CellType.ENTRANCE);
        twoEntrances[0][1] = new Cell(CellType.ENTRANCE);
        twoEntrances[7][7] = new Cell(CellType.EXIT);
        Maze dupMaze = new Maze(8, 8, twoEntrances, new Position(0, 0), List.of(new Position(7, 7)));
        assertThrows(IllegalArgumentException.class, () -> MazeValidator.validate(dupMaze));
    }

    @Test
    void rejectsUnpairedOrAsymmetricLoophole() {
        Cell[][] grid = floorGrid(8, 8);
        grid[0][0] = new Cell(CellType.ENTRANCE);
        grid[7][7] = new Cell(CellType.EXIT);
        grid[2][2] = new Cell(CellType.LOOPHOLE); // null partner
        Maze unpaired = new Maze(8, 8, grid, new Position(0, 0), List.of(new Position(7, 7)));
        assertThrows(IllegalArgumentException.class, () -> MazeValidator.validate(unpaired));

        grid[2][2].setPartner(new Position(3, 3)); // target is FLOOR, not LOOPHOLE
        assertThrows(IllegalArgumentException.class, () -> MazeValidator.validate(unpaired));
    }

    @Test
    void rejectsExitWalledOffFromEntrance() {
        MazeBuilder builder = new MazeBuilder()
                .size(8, 8)
                .tile(new Position(0, 0), CellType.ENTRANCE)
                .tile(new Position(7, 7), CellType.EXIT);
        for (int y = 0; y < 8; y++) {
            builder.tile(new Position(4, y), CellType.WALL);
        }

        assertThrows(IllegalArgumentException.class, builder::build);
    }

    @Test
    void rejectsExitOnlyReachableThroughWell() {
        MazeBuilder builder = new MazeBuilder()
                .size(8, 8)
                .tile(new Position(0, 0), CellType.ENTRANCE)
                .tile(new Position(7, 7), CellType.EXIT);
        // Wall off column 4 except one cell that is a WELL
        for (int y = 0; y < 8; y++) {
            builder.tile(new Position(4, y), y == 3 ? CellType.WELL : CellType.WALL);
        }

        assertThrows(IllegalArgumentException.class, builder::build);
    }

    @Test
    void acceptsExitReachableViaLoopholeAcrossWall() {
        MazeBuilder builder = new MazeBuilder()
                .size(8, 8)
                .tile(new Position(0, 0), CellType.ENTRANCE)
                .tile(new Position(7, 7), CellType.EXIT)
                .pairLoopholes(new Position(2, 2), new Position(6, 6));
        for (int y = 0; y < 8; y++) {
            builder.tile(new Position(4, y), CellType.WALL);
        }

        assertDoesNotThrow(builder::build);
    }
}
