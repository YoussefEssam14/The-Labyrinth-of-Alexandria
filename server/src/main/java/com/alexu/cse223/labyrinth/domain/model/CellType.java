package com.alexu.cse223.labyrinth.domain.model;

/**
 * Tile categories for {@link Cell}s in a {@link Maze}, defining terrain behavior and
 * enemy passability.
 */
public enum CellType {
    WALL,
    FLOOR,
    ENTRANCE,
    EXIT,
    WELL,
    LOOPHOLE;

    /**
     * Checks whether patrolling enemies may enter a cell of this type (false for WALL, WELL, LOOPHOLE).
     *
     * @return {@code true} if enemies can step onto this tile, {@code false} otherwise
     */
    public boolean isEnemyPassable() {
        return this != WALL && this != WELL && this != LOOPHOLE;
    }
}
