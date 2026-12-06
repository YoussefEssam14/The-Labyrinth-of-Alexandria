package com.alexu.cse223.labyrinth.domain.events;

import com.alexu.cse223.labyrinth.domain.model.Position;

public class HudSnapshot {
    private int lives;
    private Position position;
    private int turn;
    private int gemsCollected;
    private String levelId;
    private double exitBearingDegrees;

    /**
     * Returns remaining hero lives displayed in the HUD ({@code [0, 5]}).
     *
     * @return remaining lives
     */
    public int getLives() {
        return lives;
    }

    /**
     * Updates remaining hero lives in the HUD projection.
     *
     * @param lives remaining lives
     */
    public void setLives(int lives) {
        this.lives = lives;
    }

    /**
     * Returns the hero's current grid coordinate displayed in the HUD.
     *
     * @return current {@link Position}
     */
    public Position getPosition() {
        return position;
    }

    /**
     * Updates the hero's grid coordinate in the HUD projection.
     *
     * @param position current {@link Position}
     */
    public void setPosition(Position position) {
        this.position = position;
    }

    /**
     * Returns the current turn number shown in the HUD.
     *
     * @return turn count
     */
    public int getTurn() {
        return turn;
    }

    /**
     * Updates the turn number shown in the HUD.
     *
     * @param turn turn count
     */
    public void setTurn(int turn) {
        this.turn = turn;
    }

    /**
     * Returns total gems collected so far in the session.
     *
     * @return collected gem count
     */
    public int getGemsCollected() {
        return gemsCollected;
    }

    /**
     * Updates collected gem count in the HUD projection.
     *
     * @param gemsCollected collected gem count
     */
    public void setGemsCollected(int gemsCollected) {
        this.gemsCollected = gemsCollected;
    }

    /**
     * Returns the active difficulty level identifier shown in the HUD.
     *
     * @return level ID
     */
    public String getLevelId() {
        return levelId;
    }

    /**
     * Sets the active difficulty level identifier shown in the HUD.
     *
     * @param levelId level ID
     */
    public void setLevelId(String levelId) {
        this.levelId = levelId;
    }

    /**
     * Returns the compass bearing in degrees from the hero toward the nearest exit.
     *
     * @return exit bearing in degrees
     */
    public double getExitBearingDegrees() {
        return exitBearingDegrees;
    }

    /**
     * Sets the compass bearing in degrees toward the nearest exit.
     *
     * @param exitBearingDegrees exit bearing in degrees
     */
    public void setExitBearingDegrees(double exitBearingDegrees) {
        this.exitBearingDegrees = exitBearingDegrees;
    }
}
