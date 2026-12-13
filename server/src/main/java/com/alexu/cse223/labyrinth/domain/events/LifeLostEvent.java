package com.alexu.cse223.labyrinth.domain.events;

/**
 * {@link GameEvent} published when the hero loses a life during a game session.
 *
 * @param gameId         unique identifier of the game session
 * @param turn           turn number on which the life was lost
 * @param cause          {@link LifeLossCause} indicating why the hero lost a life
 * @param livesRemaining number of hero lives remaining after the penalty
 */
public record LifeLostEvent(String gameId, int turn, LifeLossCause cause, int livesRemaining) implements GameEvent {}