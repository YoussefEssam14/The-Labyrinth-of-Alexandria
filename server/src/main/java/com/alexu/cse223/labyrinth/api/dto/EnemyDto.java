package com.alexu.cse223.labyrinth.api.dto;

import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * Wire representation of an enemy entity on the maze board.
 *
 * @param id       unique identifier of the enemy within the session
 * @param position current grid coordinates of the enemy
 */
public record EnemyDto(int id, Position position) {}
