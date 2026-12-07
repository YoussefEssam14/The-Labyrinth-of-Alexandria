package com.alexu.cse223.labyrinth.domain.model;

public class Gem {
    private int id;
    private Position position;

    public Gem(Position position) {
        this(0, position);
    }

    public Gem(int id, Position position) {
        this.id = id;
        this.position = position;
    }

    /**
     * Returns the numeric identifier of this gem within the session.
     *
     * @return gem ID
     */
    public int getId() {
        return id;
    }

    /**
     * Sets the numeric identifier of this gem within the session.
     *
     * @param id gem ID
     */
    public void setId(int id) {
        this.id = id;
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
