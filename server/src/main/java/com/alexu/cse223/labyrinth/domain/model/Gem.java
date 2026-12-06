package com.alexu.cse223.labyrinth.domain.model;

public class Gem {
    private Position position;

    public Gem(Position position) {
        this.position = position;
    }

    /**
     * Returns the floor coordinate where this gem is currently placed.
     *
     * @return gem {@link Position}
     */
    public Position getPosition() {
        return position;
    }

    /**
     * Updates the floor coordinate of this gem.
     *
     * @param position new {@link Position}
     */
    public void setPosition(Position position) {
        this.position = position;
    }
}
