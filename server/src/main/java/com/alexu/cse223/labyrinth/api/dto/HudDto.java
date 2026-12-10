package com.alexu.cse223.labyrinth.api.dto;

import com.alexu.cse223.labyrinth.domain.model.Position;

public record HudDto (int lives, Position position, int turn, int gemsCollected, String levelId, double exitBearingDegrees) {}
