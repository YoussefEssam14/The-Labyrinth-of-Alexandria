package com.alexu.cse223.labyrinth.domain.events;

public interface GameEvent {
    String gameId();
    int turn();
}