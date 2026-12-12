package com.alexu.cse223.labyrinth.domain.model;

/**
 * Player-controlled hero entity in a game session, tracking current grid {@link Position},
 * remaining lives (capped at {@value #MAX_LIVES}), and collected gem count.
 */
public class Hero {
    public static final int MAX_LIVES = 5;
    private static final int INITIAL_LIVES = 3;

    private Position position;
    private int lives;
    private int gemsCollected;

    /**
     * Creates a hero at the maze entrance with {@value #INITIAL_LIVES} starting lives
     * and {@code 0} collected gems.
     *
     * @param entrance starting maze entrance {@link Position}
     */
    public Hero(Position entrance) {
        this.position = entrance;
        this.lives = INITIAL_LIVES;
        this.gemsCollected = 0;
    }

    /**
     * Decrements lives (clamped at 0) and respawns the hero at {@code entrance}
     *
     * @param entrance maze entrance {@link Position} to respawn at
     */
    public void loseLife(Position entrance) {
        if (lives > 0) {
            lives--;
        }
        this.position = entrance;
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
}
