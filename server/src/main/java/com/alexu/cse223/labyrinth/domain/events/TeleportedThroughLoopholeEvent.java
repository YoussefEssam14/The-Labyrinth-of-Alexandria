package com.alexu.cse223.labyrinth.domain.events;

import com.alexu.cse223.labyrinth.domain.model.Position;

public record TeleportedThroughLoopholeEvent(String gameId, int turn, Position from, Position to) implements GameEvent {}