package com.alexu.cse223.labyrinth.domain.events;

public record LifeLostEvent(String gameId, int turn, LifeLossCause cause, int livesRemaining) implements GameEvent {}