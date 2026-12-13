package com.alexu.cse223.labyrinth.domain.events;

import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * {@link GameEvent} published when the hero collects a gem on the maze grid.
 *
 * @param gameId     unique identifier of the game session
 * @param turn       turn number on which the gem was collected
 * @param position   grid {@link Position} where the gem was collected
 * @param livesAfter number of hero lives remaining after collecting the gem
 */
public record GemCollectedEvent(String gameId, int turn, Position position, int livesAfter) implements GameEvent {}