package com.alexu.cse223.labyrinth.adapter;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import com.alexu.cse223.labyrinth.domain.creation.MazeBuilder;
import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.MazeSummary;
import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * {@link MazeSource} adapter that parses a legacy ASCII character grid into a validated
 * {@link Maze} via {@link MazeBuilder}.
 */
public class LegacyTextMazeAdapter implements MazeSource {
    private final List<String> rows;
    private final MazeSummary summary;

    /**
     * Adapts a legacy ASCII text grid into a {@link MazeSource}.
     * Supported characters: {@code '#'} (wall), {@code '.'} or {@code ' '} (floor),
     * {@code 'S'} (entrance), {@code 'E'} (exit), {@code 'W'} (well), and matching
     * pairs
     * of digits or lowercase letters ({@code '0'-'9'}, {@code 'a'-'z'}) for
     * loopholes.
     *
     * @param mazeId positive unique maze identifier
     * @param name   non-blank human-readable maze title
     * @param rows   non-empty list of equal-length grid rows in row-major order
     * @throws NullPointerException     if {@code name}, {@code rows}, or any row is
     *                                  {@code null}
     * @throws IllegalArgumentException if {@code mazeId <= 0}, {@code name} is
     *                                  blank,
     *                                  {@code rows} is empty, rows are empty, or
     *                                  row lengths differ
     */
    public LegacyTextMazeAdapter(int mazeId, String name, List<String> rows) {
        if (mazeId <= 0) {
            throw new IllegalArgumentException("mazeId must be positive: " + mazeId);
        }
        Objects.requireNonNull(name, "name must not be null");
        Objects.requireNonNull(rows, "rows must not be null");
        if (name.isBlank()) {
            throw new IllegalArgumentException("name must not be blank");
        }
        if (rows.isEmpty()) {
            throw new IllegalArgumentException("rows must not be empty");
        }

        int width = -1;
        for (int y = 0; y < rows.size(); y++) {
            String row = Objects.requireNonNull(rows.get(y), "row " + y + " must not be null");
            if (row.isEmpty()) {
                throw new IllegalArgumentException("row " + y + " must not be empty");
            }
            if (width == -1) {
                width = row.length();
            } else if (row.length() != width) {
                throw new IllegalArgumentException(
                        "row " + y + " length (" + row.length() + ") does not match expected width (" + width + ")");
            }
        }

        this.rows = List.copyOf(rows);
        this.summary = new MazeSummary(mazeId, name, width, this.rows.size());
    }

    /**
     * {@inheritDoc}
     */
    @Override
    public int id() {
        return summary.getId();
    }

    /**
     * {@inheritDoc}
     */
    @Override
    public MazeSummary metadata() {
        return summary;
    }

    /**
     * Parses the ASCII text rows into a validated {@link Maze} via
     * {@link MazeBuilder}.
     *
     * @return validated {@link Maze} instance
     * @throws IllegalArgumentException if any symbol is unknown, a loophole symbol
     *                                  does not appear
     *                                  exactly twice, or maze validation fails
     */
    @Override
    public Maze load() {
        int width = summary.getWidth();
        int height = summary.getHeight();
        MazeBuilder builder = new MazeBuilder().size(width, height);
        Map<Character, List<Position>> loopholes = new HashMap<>();

        for (int y = 0; y < height; y++) {
            String row = rows.get(y);
            for (int x = 0; x < width; x++) {
                char ch = row.charAt(x);
                Position pos = new Position(x, y);
                switch (ch) {
                    case '#' -> builder.tile(pos, CellType.WALL);
                    case '.', ' ' -> builder.tile(pos, CellType.FLOOR);
                    case 'S' -> builder.tile(pos, CellType.ENTRANCE);
                    case 'E' -> builder.tile(pos, CellType.EXIT);
                    case 'W' -> builder.tile(pos, CellType.WELL);
                    default -> {
                        if (Character.isDigit(ch) || (ch >= 'a' && ch <= 'z')) {
                            loopholes.computeIfAbsent(ch, k -> new ArrayList<>()).add(pos);
                        } else {
                            throw new IllegalArgumentException(
                                    "Unknown tile symbol '" + ch + "' at (" + x + ", " + y + ")");
                        }
                    }
                }
            }
        }

        for (Map.Entry<Character, List<Position>> entry : loopholes.entrySet()) {
            List<Position> pair = entry.getValue();
            if (pair.size() != 2) {
                throw new IllegalArgumentException(
                        "Loophole symbol '" + entry.getKey() + "' must appear exactly twice, found " + pair.size());
            }
            builder.pairLoopholes(pair.get(0), pair.get(1));
        }

        return builder.build();
    }
}
