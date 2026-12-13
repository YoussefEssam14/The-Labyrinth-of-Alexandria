package com.alexu.cse223.labyrinth.api.dto;

import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * Heads-Up Display projection summarizing the player's current status.
 *
 * @param lives              remaining hero lives
 * @param position           hero's current grid position
 * @param turn               number of valid turns completed
 * @param gemsCollected      total gems collected so far in the session
 * @param levelId            active difficulty level identifier
 * @param exitBearingDegrees compass angle in degrees from the hero toward the nearest exit
 */
public record HudDto (int lives, Position position, int turn, int gemsCollected, String levelId, double exitBearingDegrees) {}
