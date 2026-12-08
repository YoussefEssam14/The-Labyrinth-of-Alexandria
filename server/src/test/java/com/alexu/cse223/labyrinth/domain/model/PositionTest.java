package com.alexu.cse223.labyrinth.domain.model;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class PositionTest {

    @Test
    void stepMovesOneCellInEachDirection() {
        Position origin = new Position(3, 4);

        assertEquals(new Position(3, 3), origin.step(Direction.UP));
        assertEquals(new Position(3, 5), origin.step(Direction.DOWN));
        assertEquals(new Position(2, 4), origin.step(Direction.LEFT));
        assertEquals(new Position(4, 4), origin.step(Direction.RIGHT));
    }

    @Test
    void stepRejectsNullDirection() {
        Position origin = new Position(1, 1);
        assertThrows(NullPointerException.class, () -> origin.step(null));
    }

    @Test
    void manhattanComputesL1Distance() {
        Position a = new Position(1, 2);
        Position b = new Position(4, 6);

        assertEquals(7, a.manhattan(b));
        assertEquals(7, b.manhattan(a));
        assertEquals(0, a.manhattan(a));
    }

    @Test
    void equalsHashCodeAndToStringReflectCoordinates() {
        Position a = new Position(2, 5);
        Position same = new Position(2, 5);
        Position diff = new Position(5, 2);

        assertEquals(a, a);
        assertEquals(a, same);
        assertEquals(a.hashCode(), same.hashCode());
        assertNotEquals(a, diff);
        assertNotEquals(a, "not-a-position");
        assertEquals("(2, 5)", a.toString());
    }

    @Test
    void cellTypeEnemyPassabilityMatchesSpecRules() {
        assertTrue(CellType.FLOOR.isEnemyPassable());
        assertTrue(CellType.ENTRANCE.isEnemyPassable());
        assertTrue(CellType.EXIT.isEnemyPassable());
        assertFalse(CellType.WALL.isEnemyPassable());
        assertFalse(CellType.WELL.isEnemyPassable());
        assertFalse(CellType.LOOPHOLE.isEnemyPassable());
    }
}
