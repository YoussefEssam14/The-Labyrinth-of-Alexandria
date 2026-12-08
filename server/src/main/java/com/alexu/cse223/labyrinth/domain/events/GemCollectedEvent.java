package com.alexu.cse223.labyrinth.domain.events;

import com.alexu.cse223.labyrinth.domain.model.Position;

public class GemCollectedEvent implements GameEvent {
    private final String gameId;
    private final int turn;
    private final Position position;
    private final int livesAfter;

    public GemCollectedEvent(String gameId, int turn, Position position, int livesAfter) {
        this.gameId = gameId;
        this.turn = turn;
        this.position = position;
        this.livesAfter = livesAfter;
    }

    @Override
    public String gameId() {
        return gameId;
    }

    @Override
    public int turn() {
        return turn;
    }

    public Position position() {
        return position;
    }

    public int livesAfter() {
        return livesAfter;
    }
}