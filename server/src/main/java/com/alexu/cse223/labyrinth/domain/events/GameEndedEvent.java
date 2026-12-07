package com.alexu.cse223.labyrinth.domain.events;

import com.alexu.cse223.labyrinth.domain.model.GameStatus;
import com.alexu.cse223.labyrinth.domain.model.Score;

public class GameEndedEvent implements GameEvent {
    private final String gameId;
    private final int turn;
    private final GameStatus status;
    private final Score score;

    public GameEndedEvent(String gameId, int turn, GameStatus status, Score score) {
        this.gameId = gameId;
        this.turn = turn;
        this.status = status;
        this.score = score;
    }

    @Override 
    public String gameId() {
        return gameId;
    }

    @Override 
    public int turn() {
        return turn;
    }

    public GameStatus status() {
        return status;
    }

    public Score score() {
        return score;
    }
}
