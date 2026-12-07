package com.alexu.cse223.labyrinth.domain.model;

public class Enemy {
    private int id;
    private Position position;

    public Enemy(Position position) {
        this(0, position);
    }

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
     * Sets the numeric identifier of this enemy within the session.
     *
     * @param id enemy ID
     */
    public void setId(int id) {
        this.id = id;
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

    /**
     * Assigns the enemy's grid coordinate directly.
     *
     * @param position new {@link Position}
     */
    public void setPosition(Position position) {
        this.position = position;
    }
}
