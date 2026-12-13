package com.alexu.cse223.labyrinth.domain.events;

/**
 * Observer contract for receiving synchronous domain {@link GameEvent} notifications
 * dispatched by a {@link GameEventPublisher} during an active session.
 */
public interface GameObserver {

    /**
     * Processes a resolved domain event broadcast during gameplay.
     * Assumes synchronous, chronological delivery for a single active session;
     * unrecognized {@link GameEvent} subtypes must be ignored safely.
     *
     * @param event non-null domain event emitted by the engine
     * @throws NullPointerException if {@code event} is {@code null}
     */
    void onEvent(GameEvent event);
}