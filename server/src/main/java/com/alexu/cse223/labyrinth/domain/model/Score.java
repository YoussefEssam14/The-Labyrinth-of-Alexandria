package com.alexu.cse223.labyrinth.domain.model;

import java.time.Duration;

/**
 * Immutable performance summary of a game session, recording gems collected, valid turns
 * taken, remaining hero lives, and elapsed wall-clock {@link Duration}.
 */
public class Score {
    private final int gemsCollected;
    private final int turns;
    private final int livesRemaining;
    private final Duration elapsed;

    /**
     * Creates an immutable end-of-game score summary from final performance metrics.
     *
     * @param gemsCollected  total gems collected before the game ended
     * @param turns          total valid turns taken before the game ended
     * @param livesRemaining remaining hero lives ({@code 0} on loss, {@code 1} to
     *                       {@value Hero#MAX_LIVES} on win)
     * @param elapsed        wall-clock {@link Duration} elapsed from game start to game end
     */
    public Score(int gemsCollected, int turns, int livesRemaining, Duration elapsed) {
        this.gemsCollected = gemsCollected;
        this.turns = turns;
        this.livesRemaining = livesRemaining;
        this.elapsed = elapsed;
    }

    /**
     * Returns total gems collected before the game ended.
     *
     * @return collected gem count
     */
    public int getGemsCollected() {
        return gemsCollected;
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
     * Returns lives left at game end ({@code 0} on loss, {@code 1..5} on win).
     *
     * @return remaining lives
     */
    public int getLivesRemaining() {
        return livesRemaining;
    }

    /**
     * Returns wall-clock duration between session start and score computation.
     *
     * @return elapsed {@link Duration}
     */
    public Duration getElapsed() {
        return elapsed;
    }
}
