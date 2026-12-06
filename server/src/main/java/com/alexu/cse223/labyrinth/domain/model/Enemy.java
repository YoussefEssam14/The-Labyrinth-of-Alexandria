package com.alexu.cse223.labyrinth.domain.model;

public class Enemy {
    private Position position;

    public Enemy(Position position) {
        this.position = position;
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
