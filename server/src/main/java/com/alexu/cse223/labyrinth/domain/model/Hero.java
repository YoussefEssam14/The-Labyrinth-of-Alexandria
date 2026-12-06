package com.alexu.cse223.labyrinth.domain.model;

import java.util.Objects;

public class Hero {
    public static final int MAX_LIVES = 5;
    private static final int INITIAL_LIVES = 3;

    private Position position;
    private int lives;
    private int gemsCollected;
    private boolean arrivedByLoophole;

    public Hero(Position entrance) {
        this.position = entrance;
        this.lives = INITIAL_LIVES;
        this.gemsCollected = 0;
        this.arrivedByLoophole = false;
    }

    /**
     * Decrements lives (clamped at 0), respawns the hero at {@code entrance}, and clears {@code arrivedByLoophole}.
     *
     * @param entrance maze entrance {@link Position} to respawn at
     */
    public void loseLife(Position entrance) {
        if (lives > 0) {
            lives--;
        }
        this.position = entrance;
        this.arrivedByLoophole = false;
    }

    /**
     * Increments collected gems and grants one life up to {@link #MAX_LIVES} (5).
     */
    public void collectGem() {
        gemsCollected++;
        if (lives < MAX_LIVES) {
            lives++;
        }
    }

    /**
     * Moves the hero to {@code p}.
     *
     * @param p destination {@link Position}
     */
    public void moveTo(Position p) {
        this.position = p;
    }

    /**
     * Returns the hero's current grid coordinate.
     *
     * @return current {@link Position}
     */
    public Position getPosition() {
        return position;
    }

    /**
     * Returns remaining lives in {@code [0, MAX_LIVES]}.
     *
     * @return remaining life count
     */
    public int getLives() {
        return lives;
    }

    /**
     * Returns total gems collected in this session.
     *
     * @return collected gem count
     */
    public int getGemsCollected() {
        return gemsCollected;
    }

    /**
     * Indicates whether the hero arrived at the current cell via loophole teleportation,
     * preventing immediate re-triggering of the paired loophole.
     *
     * @return {@code true} if arrived via loophole on this turn
     */
    public boolean isArrivedByLoophole() {
        return arrivedByLoophole;
    }

    /**
     * Sets whether the hero arrived at the current cell via loophole teleportation.
     *
     * @param arrivedByLoophole {@code true} after teleporting, {@code false} otherwise
     */
    public void setArrivedByLoophole(boolean arrivedByLoophole) {
        this.arrivedByLoophole = arrivedByLoophole;
    }
}
