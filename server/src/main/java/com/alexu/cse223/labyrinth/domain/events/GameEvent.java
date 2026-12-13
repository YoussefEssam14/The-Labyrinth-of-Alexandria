package com.alexu.cse223.labyrinth.domain.events;

/**
 * Contract for immutable domain events emitted during a turn in a game session.
 */
public interface GameEvent {

    /**
     * Returns the unique identifier of the game session that produced this event.
     *
     * @return game session ID
     */
    String gameId();

    /**
     * Returns the turn number during which this event occurred.
     *
     * @return turn count at the time the event was emitted
     */
    int turn();
}