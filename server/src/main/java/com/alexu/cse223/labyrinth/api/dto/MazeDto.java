package com.alexu.cse223.labyrinth.api.dto;

import java.util.List;

import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Position;

public record MazeDto(int width, int height, CellType[][] cells, Position entrance, List<Position> exits) {}
