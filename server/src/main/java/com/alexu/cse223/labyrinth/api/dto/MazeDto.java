package com.alexu.cse223.labyrinth.api.dto;

import java.util.List;

import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * Full grid layout of a maze exposed by {@link com.alexu.cse223.labyrinth.api.MazesController}.
 *
 * @param width    number of columns in the maze grid
 * @param height   number of rows in the maze grid
 * @param cells    two-dimensional {@link CellType} grid indexed {@code [y][x]}
 * @param entrance starting hero entrance coordinate
 * @param exits    list of exit coordinates that win the game when reached
 */
public record MazeDto(int width, int height, CellType[][] cells, Position entrance, List<Position> exits) {}
