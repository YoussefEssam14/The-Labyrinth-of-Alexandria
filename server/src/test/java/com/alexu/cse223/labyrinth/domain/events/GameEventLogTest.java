package com.alexu.cse223.labyrinth.domain.events;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import org.junit.jupiter.api.Test;

class GameEventLogTest {

    private record StubEvent(String gameId, int turn) implements GameEvent {
    }

    @Test
    void entriesIsInitiallyEmpty() {
        GameEventLog log = new GameEventLog();
        assertTrue(log.entries().isEmpty());
    }

    @Test
    void onEventRejectsNull() {
        GameEventLog log = new GameEventLog();
        assertThrows(NullPointerException.class, () -> log.onEvent(null));
    }

    @Test
    void entriesReturnsIsolatedImmutableSnapshotInOrder() {
        GameEventLog log = new GameEventLog();
        GameEvent e1 = new StubEvent("g1", 1);
        GameEvent e2 = new StubEvent("g1", 2);
        log.onEvent(e1);

        List<GameEvent> snapshot = log.entries();
        log.onEvent(e2);

        assertEquals(List.of(e1), snapshot);
        assertEquals(List.of(e1, e2), log.entries());
        assertThrows(UnsupportedOperationException.class, () -> snapshot.add(e1));
    }
}