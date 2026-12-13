package com.alexu.cse223.labyrinth.domain.events;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/**
 * In-memory {@link GameObserver} implementation that records resolved {@link GameEvent}
 * instances chronologically and exposes an unmodifiable snapshot of the session's event history.
 */
public class GameEventLog implements GameObserver {
    private final List<GameEvent> entries = new ArrayList<>();

    /**
     * Appends a resolved event to the session's chronological audit log.
     * Assumes events arrive sequentially as turns execute.
     *
     * @param event non-null event to record
     * @throws NullPointerException if {@code event} is {@code null}
     */
    @Override
    public void onEvent(GameEvent event) {
        entries.add(Objects.requireNonNull(event, "event must not be null"));
    }

    /**
     * Returns an unmodifiable snapshot of all recorded events in arrival order.
     * Returns an empty list if none were logged; mutating the returned list throws
     * {@link UnsupportedOperationException}.
     *
     * @return immutable list of recorded {@link GameEvent} entries
     */
    public List<GameEvent> entries() {
        return List.copyOf(entries);
    }
}