package com.alexu.cse223.labyrinth.api.dto;

import com.alexu.cse223.labyrinth.domain.model.Position;

public class HudDto {
    private int lives;
    private Position position;
    private int turn;
    private int gemsCollected;
    private String levelId;
    private double exitBearingDegrees;

    public HudDto() {}

    public HudDto(int lives, Position position, int turn, int gemsCollected, String levelId, double exitBearingDegrees) {
        this.lives = lives;
        this.position = position;
        this.turn = turn;
        this.gemsCollected = gemsCollected;
        this.levelId = levelId;
        this.exitBearingDegrees = exitBearingDegrees;
    }

    public int getLives() {
        return lives;
    }

    public void setLives(int lives) {
        this.lives = lives;
    }

    public Position getPosition() {
        return position;
    }

    public void setPosition(Position position) {
        this.position = position;
    }

    public int getTurn() {
        return turn;
    }

    public void setTurn(int turn) {
        this.turn = turn;
    }

    public int getGemsCollected() {
        return gemsCollected;
    }

    public void setGemsCollected(int gemsCollected) {
        this.gemsCollected = gemsCollected;
    }

    public String getLevelId() {
        return levelId;
    }

    public void setLevelId(String levelId) {
        this.levelId = levelId;
    }

    public double getExitBearingDegrees() {
        return exitBearingDegrees;
    }

    public void setExitBearingDegrees(double exitBearingDegrees) {
        this.exitBearingDegrees = exitBearingDegrees;
    }
}
