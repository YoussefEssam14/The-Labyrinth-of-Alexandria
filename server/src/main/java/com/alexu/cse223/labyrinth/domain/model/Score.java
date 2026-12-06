package com.alexu.cse223.labyrinth.domain.model;

import java.time.Duration;

public class Score {
    private int gemsCollected;
    private int turns;
    private int livesRemaining;
    private Duration elapsed;

    /**
     * Returns total gems collected before the game ended.
     *
     * @return collected gem count
     */
    public int getGemsCollected() {
        return gemsCollected;
    }

    /**
     * Sets total gems collected for this score summary.
     *
     * @param gemsCollected collected gem count
     */
    public void setGemsCollected(int gemsCollected) {
        this.gemsCollected = gemsCollected;
    }

    /**
     * Returns number of valid turns taken in the session.
     *
     * @return turn count
     */
    public int getTurns() {
        return turns;
    }

    /**
     * Sets number of valid turns taken in the session.
     *
     * @param turns turn count
     */
    public void setTurns(int turns) {
        this.turns = turns;
    }

    /**
     * Returns lives left at game end ({@code 0} on loss, {@code 1..5} on win).
     *
     * @return remaining lives
     */
    public int getLivesRemaining() {
        return livesRemaining;
    }

    /**
     * Sets lives left at game end.
     *
     * @param livesRemaining remaining lives
     */
    public void setLivesRemaining(int livesRemaining) {
        this.livesRemaining = livesRemaining;
    }

    /**
     * Returns wall-clock duration between session start and score computation.
     *
     * @return elapsed {@link Duration}
     */
    public Duration getElapsed() {
        return elapsed;
    }

    /**
     * Sets elapsed wall-clock duration for the session.
     *
     * @param elapsed elapsed {@link Duration}
     */
    public void setElapsed(Duration elapsed) {
        this.elapsed = elapsed;
    }
}
