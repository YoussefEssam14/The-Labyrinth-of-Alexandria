package com.alexu.cse223.labyrinth.api.dto;

import java.util.Map;

public class EventDto {
    private String type;
    private String gameId;
    private int turn;
    private Map<String, Object> data;

    public EventDto() {}

    public EventDto(String type, String gameId, int turn, Map<String, Object> data) {
        this.type = type;
        this.gameId = gameId;
        this.turn = turn;
        this.data = data;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getGameId() {
        return gameId;
    }

    public void setGameId(String gameId) {
        this.gameId = gameId;
    }

    public int getTurn() {
        return turn;
    }

    public void setTurn(int turn) {
        this.turn = turn;
    }

    public Map<String, Object> getData() {
        return data;
    }

    public void setData(Map<String, Object> data) {
        this.data = data;
    }
}
