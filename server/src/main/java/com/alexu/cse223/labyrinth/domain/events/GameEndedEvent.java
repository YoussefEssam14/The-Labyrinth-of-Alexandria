package com.alexu.cse223.labyrinth.domain.events;

import com.alexu.cse223.labyrinth.domain.model.GameStatus;
import com.alexu.cse223.labyrinth.domain.model.Score;

/**
 * {@link GameEvent} published when a game session reaches a terminal {@link GameStatus}
 * ({@link GameStatus#WON} or {@link GameStatus#LOST}).
 *
 * @param gameId unique identifier of the ended game session
 * @param turn   turn number on which the game concluded
 * @param status terminal {@link GameStatus} of the session
 * @param score  final {@link Score} summary recorded at game end
 */
public record GameEndedEvent(String gameId, int turn, GameStatus status, Score score) implements GameEvent {}