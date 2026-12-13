package com.alexu.cse223.labyrinth.domain.model;

import java.util.Objects;

/**
 * Immutable two-dimensional grid coordinate {@code (x, y)} representing zero-based column
 * and row indices in a {@link Maze}, supporting directional stepping and Manhattan distance
 * calculations.
 */
public class Position {
    private final int x;
    private final int y;

    /**
     * Creates an immutable grid coordinate at {@code (x, y)}.
     *
     * @param x zero-based column index
     * @param y zero-based row index
     */
    public Position(int x, int y) {
        this.x = x;
        this.y = y;
    }

    /**
     * Returns the adjacent coordinate one cell away in direction {@code d}; does
     * not check maze bounds.
     *
     * @param d non-null movement {@link Direction}
     * @return new {@link Position} stepped one cell in direction {@code d}
     * @throws NullPointerException if {@code d} is {@code null}
     */
    public Position step(Direction d) {
        switch (d) {
            case UP:
                return new Position(x, y - 1);
            case DOWN:
                return new Position(x, y + 1);
            case LEFT:
                return new Position(x - 1, y);
            case RIGHT:
                return new Position(x + 1, y);
            default:
                throw new IllegalArgumentException("Unexpected direction: " + d);
        }
    }

    /**
     * Computes the Manhattan distance {@code |x - o.x| + |y - o.y|} to {@code o}.
     *
     * @param o non-null target {@link Position}
     * @return non-negative L1 distance in grid steps
     * @throws NullPointerException if {@code o} is {@code null}
     */
    public int manhattan(Position o) {
        return Math.abs(x - o.x) + Math.abs(y - o.y);
    }

    /**
     * Returns the zero-based column index.
     *
     * @return column index {@code x}
     */
    public int getX() {
        return x;
    }

    /**
     * Returns the zero-based row index.
     *
     * @return row index {@code y}
     */
    public int getY() {
        return y;
    }

    /**
     * Compares two positions by their {@code (x, y)} coordinates.
     *
     * @param o object to compare against
     * @return {@code true} if {@code o} is a {@link Position} with equal {@code x}
     *         and {@code y}
     */
    @Override
    public boolean equals(Object o) {
        if (this == o)
            return true;
        if (!(o instanceof Position other))
            return false;
        return x == other.x && y == other.y;
    }

    /**
     * Computes a hash code consistent with {@link #equals(Object)}.
     *
     * @return hash code from {@code x} and {@code y}
     */
    @Override
    public int hashCode() {
        return Objects.hash(x, y);
    }

    /**
     * Formats this coordinate as {@code "(x, y)"}.
     *
     * @return string representation of this coordinate
     */
    @Override
    public String toString() {
        return "(" + x + ", " + y + ")";
    }
}
