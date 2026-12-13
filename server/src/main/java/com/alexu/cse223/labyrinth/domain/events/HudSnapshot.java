package com.alexu.cse223.labyrinth.domain.events;

import com.alexu.cse223.labyrinth.domain.model.Hero;
import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * Immutable point-in-time snapshot of heads-up display (HUD) state projected by
 * {@link HudProjector}, capturing remaining hero lives, current {@link Position}, turn count,
 * collected gems, active level identifier, and compass bearing toward the nearest exit.
 */
public final class HudSnapshot {
    private final int lives;
    private final Position position;
    private final int turn;
    private final int gemsCollected;
    private final String levelId;
    private final double exitBearingDegrees;

    /**
     * Creates a turn-{@code 0} HUD snapshot with {@code 0} gems collected.
     * Assumes {@code lives} is in {@code [0, 5]}, {@code position} is the maze entrance,
     * and {@code exitBearingDegrees} is normalized to {@code [0.0, 360.0)}.
     *
     * @param lives              starting hero lives in {@code [0, 5]}
     * @param position           starting grid {@link Position}
     * @param levelId            active difficulty level identifier
     * @param exitBearingDegrees initial clockwise exit bearing in {@code [0.0, 360.0)}
     */
    public HudSnapshot(int lives, Position position, String levelId, double exitBearingDegrees) {
        this(lives, position, 0, 0, levelId, exitBearingDegrees);
    }

    /**
     * Creates a HUD snapshot with explicit values for all fields.
     * Assumes {@code turn >= 0}, {@code gemsCollected >= 0}, {@code lives} is in {@code [0, 5]},
     * and {@code exitBearingDegrees} is normalized to {@code [0.0, 360.0)}.
     *
     * @param lives              remaining hero lives in {@code [0, 5]}
     * @param position           current grid {@link Position}
     * @param turn               zero-based turn counter ({@code >= 0})
     * @param gemsCollected      cumulative gems collected ({@code >= 0})
     * @param levelId            active difficulty level identifier
     * @param exitBearingDegrees clockwise exit bearing in {@code [0.0, 360.0)}
     */
    public HudSnapshot(int lives, Position position, int turn, int gemsCollected, String levelId,
            double exitBearingDegrees) {
        this.lives = lives;
        this.position = position;
        this.turn = turn;
        this.gemsCollected = gemsCollected;
        this.levelId = levelId;
        this.exitBearingDegrees = exitBearingDegrees;
    }

    /**
     * Returns remaining hero lives displayed in the HUD (0, {@link Hero#MAX_LIVES}).
     *
     * @return remaining lives
     */
    public int getLives() {
        return lives;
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
     * Returns the current turn number shown in the HUD.
     *
     * @return turn count
     */
    public int getTurn() {
        return turn;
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
     * Returns the active difficulty level identifier shown in the HUD.
     *
     * @return level ID
     */
    public String getLevelId() {
        return levelId;
    }

    /**
     * Returns the compass bearing in degrees from the hero toward the nearest exit.
     *
     * @return exit bearing in degrees
     */
    public double getExitBearingDegrees() {
        return exitBearingDegrees;
    }
}
