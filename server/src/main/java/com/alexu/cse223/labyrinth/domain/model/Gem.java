package com.alexu.cse223.labyrinth.domain.model;

public class Gem {
    private final int id;
    private final Position position;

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
     * Returns the floor coordinate where this gem is placed.
     *
     * @return gem {@link Position}
     */
    public Position getPosition() {
        return position;
    }
}
