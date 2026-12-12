package com.alexu.cse223.labyrinth.domain.events;

import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * {@link GameEvent} published when the hero moves to a new grid {@link Position} during a turn.
 *
 * @param gameId unique identifier of the game session
 * @param turn   turn number on which the movement occurred
 * @param from   starting {@link Position} before the move
 * @param to     destination {@link Position} after the move
 */
public record HeroMovedEvent(String gameId, int turn, Position from, Position to) implements GameEvent {}