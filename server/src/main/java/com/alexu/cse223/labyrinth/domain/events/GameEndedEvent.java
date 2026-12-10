package com.alexu.cse223.labyrinth.domain.events;

import com.alexu.cse223.labyrinth.domain.model.GameStatus;
import com.alexu.cse223.labyrinth.domain.model.Score;

public record GameEndedEvent(String gameId, int turn, GameStatus status, Score score) implements GameEvent {}