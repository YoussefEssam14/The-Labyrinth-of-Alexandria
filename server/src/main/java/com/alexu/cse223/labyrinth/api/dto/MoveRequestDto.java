package com.alexu.cse223.labyrinth.api.dto;

import com.alexu.cse223.labyrinth.domain.model.Direction;

/**
 * Request body for executing one hero movement turn.
 *
 * @param direction cardinal movement {@link Direction} for the hero
 */
public record MoveRequestDto(Direction direction) {}
