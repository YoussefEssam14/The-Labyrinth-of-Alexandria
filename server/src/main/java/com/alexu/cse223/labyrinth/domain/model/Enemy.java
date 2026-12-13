package com.alexu.cse223.labyrinth.domain.model;

/**
 * Patrolling enemy entity in a game session, identified by a unique numeric ID and tracking its
 * current grid {@link Position}.
 */
public class Enemy {
    private final int id;
    private Position position;

    /**
     * Creates an enemy with the given identifier at an initial grid coordinate.
     *
     * @param id       numeric identifier of this enemy within the session
     * @param position starting grid {@link Position}
     */
    public Enemy(int id, Position position) {
        this.id = id;
        this.position = position;
    }

    /**
     * Returns the numeric identifier of this enemy within the session.
     *
     * @return enemy ID
     */
    public int getId() {
        return id;
    }

    /**
     * Relocates this enemy to the next cell chosen by its movement strategy.
     *
     * @param p destination {@link Position}
     */
    public void moveTo(Position p) {
        position = p;
    }

    /**
     * Returns the enemy's current grid coordinate.
     *
     * @return occupied {@link Position}
     */
    public Position getPosition() {
        return position;
    }
}
