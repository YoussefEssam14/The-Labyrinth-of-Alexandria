package com.alexu.cse223.labyrinth.domain.model;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/**
 * Two-dimensional labyrinth grid of {@link Cell} tiles with dimensions in
 * [{@value #MIN_DIMENSION}, {@value #MAX_DIMENSION}], defining the hero entrance,
 * exit {@link Position}s, and spatial query helpers.
 */
public class Maze {
    public static final int MIN_DIMENSION = 8;
    public static final int MAX_DIMENSION = 40;

    private final int width;
    private final int height;
    private final Cell[][] cells;
    private final Position entrance;
    private final List<Position> exits;

    /**
     * Creates a maze with validated dimensions, a hero entrance, and an unmodifiable copy of
     * {@code exits}.
     *
     * @param width    grid width in columns, between {@value #MIN_DIMENSION} and
     *                 {@value #MAX_DIMENSION}
     * @param height   grid height in rows, between {@value #MIN_DIMENSION} and
     *                 {@value #MAX_DIMENSION}
     * @param cells    row-major {@code [height][width]} grid of {@link Cell} tiles
     * @param entrance starting and respawn {@link Position} for the hero
     * @param exits    non-empty list of exit {@link Position} coordinates
     * @throws IllegalArgumentException if {@code width} or {@code height} is outside
     *                                  [{@value #MIN_DIMENSION}, {@value #MAX_DIMENSION}], or if
     *                                  {@code exits} is {@code null} or empty
     */
    public Maze(int width, int height, Cell[][] cells, Position entrance, List<Position> exits) {
        if (width < MIN_DIMENSION || width > MAX_DIMENSION || height < MIN_DIMENSION || height > MAX_DIMENSION) {
            throw new IllegalArgumentException("Maze dimensions must be between " + MIN_DIMENSION + " and " + MAX_DIMENSION);
        }

        if (exits == null || exits.isEmpty()) {
            throw new IllegalArgumentException("Maze must have at least one exit");
        }

        this.width = width;
        this.height = height;
        this.cells = cells;
        this.entrance = entrance;
        this.exits = List.copyOf(exits);
    }

    /**
     * Returns the {@link Cell} at {@code p}.
     *
     * @param p grid coordinate to inspect
     * @return {@link Cell} at {@code p}
     * @throws IndexOutOfBoundsException if {@code p} is outside {@code [0, width) x [0, height)}
     */
    public Cell cellAt(Position p) {
        if (!inBounds(p)) {
            throw new IndexOutOfBoundsException("Position out of maze bounds: " + p);
        }
        return cells[p.getY()][p.getX()];
    }

    /**
     * Checks whether {@code p} lies within {@code [0, width) x [0, height)}.
     *
     * @param p non-null coordinate to test
     * @return {@code true} if inside grid bounds, {@code false} otherwise
     */
    public boolean inBounds(Position p) {
        return p.getX() >= 0 && p.getX() < width && p.getY() >= 0 && p.getY() < height;
    }

    /**
     * Returns the exit with minimum Manhattan distance from {@code from} (first wins on ties).
     *
     * @param from reference {@link Position}
     * @return nearest exit {@link Position}
     */
    public Position nearestExit(Position from) {
        Position best = exits.get(0);
        int bestDist = from.manhattan(best);
        for (int i = 1; i < exits.size(); i++) {
            Position candidate = exits.get(i);
            int dist = from.manhattan(candidate);
            if (dist < bestDist) {
                best = candidate;
                bestDist = dist;
            }
        }
        return best;
    }

    /**
     * Returns an unmodifiable list of {@link CellType#FLOOR} coordinates not in {@code taken}.
     *
     * @param taken set of occupied coordinates (e.g., hero, enemies, gems)
     * @return unmodifiable list of free floor {@link Position}s
     */
    public List<Position> freeFloor(Set<Position> taken) {
        List<Position> free = new ArrayList<>();
        for (int y = 0; y < height; y++) {
            for (int x = 0; x < width; x++) {
                if (cells[y][x].getType() == CellType.FLOOR) {
                    Position candidate = new Position(x, y);
                    if (!taken.contains(candidate)) {
                        free.add(candidate);
                    }
                }
            }
        }
        return List.copyOf(free);
    }

    /**
     * Returns maze width in columns ({@code [8, 40]}).
     *
     * @return grid width
     */
    public int getWidth() {
        return width;
    }

    /**
     * Returns maze height in rows ({@code [8, 40]}).
     *
     * @return grid height
     */
    public int getHeight() {
        return height;
    }

    /**
     * Returns the single entrance coordinate where the hero starts and respawns.
     *
     * @return entrance {@link Position}
     */
    public Position getEntrance() {
        return entrance;
    }

    /**
     * Returns the unmodifiable list of exit coordinates on this maze.
     *
     * @return list of exit {@link Position}s
     */
    public List<Position> getExits() {
        return exits;
    }

    /**
     * Returns a defensive copy of the maze grid as a 2D array of {@link CellType} values
     * in row-major order ({@code [y][x]}).
     *
     * @return {@code [height][width]} array of {@link CellType} values
     */
    public CellType[][] getCells() {
        CellType[][] cells = new CellType[height][width];
        for (int i = 0; i < height; i++) {
            for (int j = 0; j < width; j++) {
                cells[i][j] = this.cells[i][j].getType();
            }
        }
        return cells;
    }
}
