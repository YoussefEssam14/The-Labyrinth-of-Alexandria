package com.alexu.cse223.labyrinth.domain.events;

import com.alexu.cse223.labyrinth.domain.model.Position;

public class TeleportedThroughLoopholeEvent implements GameEvent {
    private final String gameId;
    private final int turn;
    private final Position from;
    private final Position to;

    public TeleportedThroughLoopholeEvent(String gameId, int turn, Position from, Position to) {
        this.gameId = gameId;
        this.turn = turn;
        this.from = from;
        this.to = to;
    }

    @Override
    public String gameId() {
        return gameId;
    }

    @Override
    public int turn() {
        return turn;
    }

    public Position from() {
        return from;
    }

    public Position to() {
        return to;
    }
}