package com.alexu.cse223.labyrinth.facade;

import java.util.List;
import java.util.Objects;

import com.alexu.cse223.labyrinth.domain.events.GameEvent;

/**
 * Immutable result of executing a single turn in a game session, pairing the
 * updated {@link GameSnapshot} with the ordered {@link GameEvent}s emitted
 * during that turn.
 */
public final class TurnOutcome {
    private final GameSnapshot snapshot;
    private final List<GameEvent> events;

    /**
     * Creates an immutable turn outcome from the post-turn snapshot and emitted events.
     *
     * @param snapshot game state snapshot captured after the turn completed
     * @param events   domain events emitted in order during the turn
     * @throws NullPointerException if {@code snapshot}, {@code events}, or any element in
     *                              {@code events} is {@code null}
     */
    public TurnOutcome(GameSnapshot snapshot, List<GameEvent> events) {
        this.snapshot = Objects.requireNonNull(snapshot, "snapshot must not be null");
        this.events = List.copyOf(events);
    }

    /**
     * Returns the game state snapshot captured after the turn completed.
     *
     * @return resulting {@link GameSnapshot}
     */
    public GameSnapshot getSnapshot() {
        return snapshot;
    }

    /**
     * Returns the domain events emitted in order during this turn.
     *
     * @return unmodifiable list of {@link GameEvent}s
     */
    public List<GameEvent> getEvents() {
        return events;
    }
}