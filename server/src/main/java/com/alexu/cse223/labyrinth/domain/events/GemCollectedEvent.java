package com.alexu.cse223.labyrinth.domain.events;

import com.alexu.cse223.labyrinth.domain.model.Position;

public record GemCollectedEvent(String gameId, int turn, Position position, int livesAfter) implements GameEvent {}