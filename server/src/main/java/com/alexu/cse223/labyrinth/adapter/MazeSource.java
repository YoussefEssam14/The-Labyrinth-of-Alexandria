package com.alexu.cse223.labyrinth.adapter;

import com.alexu.cse223.labyrinth.domain.model.Maze;

public interface MazeSource {

    /**
     * Returns the unique positive numeric catalogue identifier for this maze
     * source.
     *
     * @return positive maze identifier
     */
    int id();

    /**
     * Parses and returns the {@link Maze} represented by this source.
     *
     * @return validated {@link Maze} instance
     */
    Maze load();
}
