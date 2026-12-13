package com.alexu.cse223.labyrinth.api.dto;

import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * Wire representation of the hero's board state.
 *
 * @param position current grid coordinates of the hero
 */
public record HeroDto(Position position) {}
