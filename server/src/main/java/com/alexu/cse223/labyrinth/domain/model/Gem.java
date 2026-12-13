package com.alexu.cse223.labyrinth.domain.model;

/**
 * Immutable collectible gem in a game session, identified by a unique numeric ID and located at a
 * floor grid {@link Position}.
 */
public class Gem {
    private final int id;
    private final Position position;

    /**
     * Creates a collectible gem with the given identifier at a floor coordinate.
     *
     * @param id       numeric identifier of this gem
     * @param position floor {@link Position} where this gem is placed
     */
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
