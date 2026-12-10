package com.alexu.cse223.labyrinth.adapter;

import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.MazeSummary;

public interface MazeSource {

    /**
     * Returns the unique positive numeric catalogue identifier for this maze
     * source.
     *
     * @return positive maze identifier
     */
    int id();

    /**
     * Returns lightweight metadata and grid dimensions for this maze without
     * exposing the full tile layout.
     *
     * @return {@link MazeSummary} for this maze source
     */
    MazeSummary metadata();

    /**
     * Parses and returns the {@link Maze} represented by this source.
     *
     * @return validated {@link Maze} instance
     */
    Maze load();
}