package com.alexu.cse223.labyrinth.domain.creation;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import com.alexu.cse223.labyrinth.domain.model.Cell;
import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;

public class MazeBuilder {
    private int width;
    private int height;
    private CellType[][] tiles;
    private final List<Position[]> loopholePairs = new ArrayList<>();

    /**
     * Sets the maze dimensions and initializes every cell to
     * {@link CellType#FLOOR}.
     *
     * @param w grid width in cells, must be in {@code [8, 40]}
     * @param h grid height in cells, must be in {@code [8, 40]}
     * @return this builder for chaining
     * @throws IllegalArgumentException if {@code w} or {@code h} is outside
     *                                  {@code [8, 40]}
     */
    public MazeBuilder size(int w, int h) {
        if (w < 8 || w > 40 || h < 8 || h > 40) {
            throw new IllegalArgumentException("width and height must be between [8, 40]");
        }

        this.width = w;
        this.height = h;
        this.tiles = new CellType[h][w];
        for (int y = 0; y < h; y++) {
            Arrays.fill(this.tiles[y], CellType.FLOOR);
        }
        // just in case the maze builder was reused
        this.loopholePairs.clear();
        return this;
    }

    /**
     * Sets the tile type at coordinate {@code p}.
     *
     * @param p grid coordinate within {@code [0, width) x [0, height)}
     * @param t non-null {@link CellType} to place at {@code p}
     * @return this builder for chaining
     * @throws IllegalStateException     if {@link #size(int, int)} has not been
     *                                   called yet
     * @throws IndexOutOfBoundsException if {@code p} is outside maze bounds
     * @throws NullPointerException      if {@code p} or {@code t} is {@code null}
     */
    public MazeBuilder tile(Position p, CellType t) {
        if (tiles == null) {
            throw new IllegalStateException("Call size(w, h) before setting tiles");
        }
        Objects.requireNonNull(p, "p must not be null");
        Objects.requireNonNull(t, "t must not be null");
        if (p.getX() < 0 || p.getX() >= width || p.getY() < 0 || p.getY() >= height) {
            throw new IndexOutOfBoundsException("Position out of maze bounds: " + p);
        }

        tiles[p.getY()][p.getX()] = t;
        return this;
    }

    /**
     * Marks {@code a} and {@code b} as {@link CellType#LOOPHOLE} cells and pairs
     * them as mutual portal targets.
     *
     * @param a first loophole {@link Position}
     * @param b second loophole {@link Position}, must differ from {@code a}
     * @return this builder for chaining
     * @throws IllegalStateException     if {@link #size(int, int)} has not been
     *                                   called yet
     * @throws IllegalArgumentException  if {@code a} equals {@code b}
     * @throws IndexOutOfBoundsException if {@code a} or {@code b} is outside maze
     *                                   bounds
     * @throws NullPointerException      if {@code a} or {@code b} is {@code null}
     */
    public MazeBuilder pairLoopholes(Position a, Position b) {
        if (tiles == null) {
            throw new IllegalStateException("Call size(w, h) before pairing loopholes");
        }
        Objects.requireNonNull(a, "a must not be null");
        Objects.requireNonNull(b, "b must not be null");
        if (a.equals(b)) {
            throw new IllegalArgumentException("Loophole endpoints must be distinct: " + a);
        }
        tile(a, CellType.LOOPHOLE);
        tile(b, CellType.LOOPHOLE);
        loopholePairs.add(new Position[] { a, b });
        return this;
    }

    /**
     * Assembles the {@link Maze} from the configured tiles and loophole pairs.
     *
     * @return constructed {@link Maze} instance
     * @throws IllegalStateException    if {@link #size(int, int)} has not been
     *                                  called yet
     * @throws IllegalArgumentException if there is not exactly one entrance or no
     *                                  exits
     */
    public Maze build() {
        if (tiles == null) {
            throw new IllegalStateException("Call size(w, h) before building the maze");
        }

        Map<Position, Position> partners = new HashMap<>();
        for (Position[] pair : loopholePairs) {
            partners.put(pair[0], pair[1]);
            partners.put(pair[1], pair[0]);
        }

        Cell[][] grid = new Cell[height][width];
        Position entrance = null;
        List<Position> exits = new ArrayList<>();

        for (int y = 0; y < height; y++) {
            for (int x = 0; x < width; x++) {
                CellType type = tiles[y][x];
                Position pos = new Position(x, y);

                if (type == CellType.ENTRANCE) {
                    if (entrance != null) {
                        throw new IllegalArgumentException("Maze must have exactly one ENTRANCE");
                    }
                    entrance = pos;
                } else if (type == CellType.EXIT) {
                    exits.add(pos);
                } else if (type == CellType.LOOPHOLE && !partners.containsKey(pos)) {
                    throw new IllegalArgumentException("Unpaired LOOPHOLE at " + pos);
                }

                Cell cell = new Cell(type);
                cell.setPartner(partners.get(pos));
                grid[y][x] = cell;
            }
        }

        if (entrance == null) {
            throw new IllegalArgumentException("Maze must have exactly one ENTRANCE");
        }
        if (exits.isEmpty()) {
            throw new IllegalArgumentException("Maze must have at least one EXIT");
        }

        return new Maze(width, height, grid, entrance, exits);
    }
}
