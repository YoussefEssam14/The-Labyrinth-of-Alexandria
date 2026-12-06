package com.alexu.cse223.labyrinth.facade;

import java.util.List;

import com.alexu.cse223.labyrinth.domain.events.GameEvent;

public class TurnOutcome {
    private GameSnapshot snapshot;
    private List<GameEvent> events;

    /**
     * Returns the game state snapshot captured after the turn completed.
     *
     * @return resulting {@link GameSnapshot}
     */
    public GameSnapshot getSnapshot() {
        return snapshot;
    }

    /**
     * Sets the post-turn game state snapshot.
     *
     * @param snapshot resulting {@link GameSnapshot}
     */
    public void setSnapshot(GameSnapshot snapshot) {
        this.snapshot = snapshot;
    }

    /**
     * Returns the domain events emitted in order during this turn.
     *
     * @return list of {@link GameEvent}s
     */
    public List<GameEvent> getEvents() {
        return events;
    }

    /**
     * Sets the domain events produced during this turn.
     *
     * @param events list of {@link GameEvent}s
     */
    public void setEvents(List<GameEvent> events) {
        this.events = events;
    }
}
