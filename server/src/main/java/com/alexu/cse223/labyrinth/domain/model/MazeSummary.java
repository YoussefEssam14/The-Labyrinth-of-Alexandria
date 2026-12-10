package com.alexu.cse223.labyrinth.domain.model;

import java.util.Objects;

/**
 * Lightweight overview of a maze exposing its identifier, display name,
 * and grid dimensions without loading the full tile matrix.
 */
public class MazeSummary {
    private final int id;
    private final String name;
    private final int width;
    private final int height;

    /**
     * Creates a maze summary with basic metadata and grid dimensions.
     *
     * @param id     unique maze identifier
     * @param name   human-readable maze title
     * @param width  number of columns in the maze grid
     * @param height number of rows in the maze grid
     */
    public MazeSummary(int id, String name, int width, int height) {
        Objects.requireNonNull(name, "name must not be null");
        if (name.isBlank()) {
            throw new IllegalArgumentException("name must not be blank");
        }
        if (width <= 0 || height <= 0) {
            throw new IllegalArgumentException("width and height must be positive");
        }
        this.id = id;
        this.name = name;
        this.width = width;
        this.height = height;
    }

    /**
     * Returns the unique identifier of the maze.
     *
     * @return maze ID
     */
    public int getId() {
        return id;
    }

    /**
     * Returns the human-readable title of the maze.
     *
     * @return maze name
     */
    public String getName() {
        return name;
    }

    /**
     * Returns the number of columns in the maze grid.
     *
     * @return grid width
     */
    public int getWidth() {
        return width;
    }

    /**
     * Returns the number of rows in the maze grid.
     *
     * @return grid height
     */
    public int getHeight() {
        return height;
    }
}