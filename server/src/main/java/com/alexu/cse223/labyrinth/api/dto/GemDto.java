package com.alexu.cse223.labyrinth.api.dto;

import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * Wire representation of an uncollected gem on the maze board.
 *
 * @param id       unique identifier of the gem within the session
 * @param position grid coordinates where the gem is located
 */
public record GemDto(int id, Position position) {}
