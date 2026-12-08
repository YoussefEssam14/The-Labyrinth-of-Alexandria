package com.alexu.cse223.labyrinth.domain.creation;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;

class MazeBuilderTest {

    @Test
    void buildCreatesNonSquareMazeWithPairedLoopholes() {
        Position entrance = new Position(0, 0);
        Position exit = new Position(9, 7);
        Position loopA = new Position(2, 1);
        Position loopB = new Position(8, 6);

        Maze maze = new MazeBuilder()
                .size(10, 8)
                .tile(entrance, CellType.ENTRANCE)
                .tile(exit, CellType.EXIT)
                .tile(new Position(5, 3), CellType.WALL)
                .pairLoopholes(loopA, loopB)
                .build();

        assertEquals(10, maze.getWidth());
        assertEquals(8, maze.getHeight());
        assertEquals(entrance, maze.getEntrance());
        assertEquals(CellType.WALL, maze.cellAt(new Position(5, 3)).getType());
        assertEquals(CellType.LOOPHOLE, maze.cellAt(loopA).getType());
        assertEquals(loopB, maze.cellAt(loopA).getPartner());
        assertEquals(loopA, maze.cellAt(loopB).getPartner());
    }

    @Test
    void methodsThrowIllegalStateWhenCalledBeforeSize() {
        MazeBuilder builder = new MazeBuilder();

        assertThrows(IllegalStateException.class, () -> builder.tile(new Position(0, 0), CellType.WALL));
        assertThrows(IllegalStateException.class,
                () -> builder.pairLoopholes(new Position(0, 0), new Position(1, 1)));
        assertThrows(IllegalStateException.class, builder::build);
    }

    @Test
    void sizeRejectsOutOfRangeDimensions() {
        MazeBuilder builder = new MazeBuilder();

        assertThrows(IllegalArgumentException.class, () -> builder.size(7, 8));
        assertThrows(IllegalArgumentException.class, () -> builder.size(41, 8));
        assertThrows(IllegalArgumentException.class, () -> builder.size(8, 7));
        assertThrows(IllegalArgumentException.class, () -> builder.size(8, 41));
    }

    @Test
    void tileRejectsNullOrOutOfBoundsPosition() {
        MazeBuilder builder = new MazeBuilder().size(10, 8);

        assertThrows(NullPointerException.class, () -> builder.tile(null, CellType.WALL));
        assertThrows(NullPointerException.class, () -> builder.tile(new Position(0, 0), null));
        assertThrows(IndexOutOfBoundsException.class, () -> builder.tile(new Position(10, 0), CellType.WALL));
        assertThrows(IndexOutOfBoundsException.class, () -> builder.tile(new Position(0, 8), CellType.WALL));
        assertThrows(IndexOutOfBoundsException.class, () -> builder.tile(new Position(-1, 0), CellType.WALL));
    }

    @Test
    void pairLoopholesRejectsIdenticalEndpointsOrNulls() {
        MazeBuilder builder = new MazeBuilder().size(8, 8);
        Position p = new Position(2, 2);

        assertThrows(IllegalArgumentException.class, () -> builder.pairLoopholes(p, new Position(2, 2)));
        assertThrows(NullPointerException.class, () -> builder.pairLoopholes(null, p));
        assertThrows(NullPointerException.class, () -> builder.pairLoopholes(p, null));
    }

    @Test
    void callingSizeAgainClearsPreviousLoopholes() {
        Position loopA = new Position(1, 1);
        Position loopB = new Position(2, 2);

        Maze maze = new MazeBuilder()
                .size(8, 8)
                .pairLoopholes(loopA, loopB)
                .size(8, 8)
                .tile(new Position(0, 0), CellType.ENTRANCE)
                .tile(new Position(7, 7), CellType.EXIT)
                .build();

        assertEquals(CellType.FLOOR, maze.cellAt(loopA).getType());
        assertNull(maze.cellAt(loopA).getPartner());
    }
}
