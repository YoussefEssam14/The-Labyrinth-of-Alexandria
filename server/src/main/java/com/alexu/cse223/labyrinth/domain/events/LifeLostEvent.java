package com.alexu.cse223.labyrinth.domain.events;

public class LifeLostEvent implements GameEvent {
    private final String gameId;
    private final int turn;
    private final LifeLossCause cause;
    private final int livesRemaining;

    public LifeLostEvent(String gameId, int turn, LifeLossCause cause, int livesRemaining) {
        this.gameId = gameId;
        this.turn = turn;
        this.cause = cause;
        this.livesRemaining = livesRemaining;
    }

    @Override
    public String gameId() {
        return gameId;
    }

    @Override
    public int turn() {
        return turn;
    }

    public LifeLossCause cause() {
        return cause;
    }

    public int livesRemaining() {
        return livesRemaining;
    }
}