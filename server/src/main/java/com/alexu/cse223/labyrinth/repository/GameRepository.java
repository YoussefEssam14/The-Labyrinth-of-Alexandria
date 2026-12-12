package com.alexu.cse223.labyrinth.repository;

import java.util.Optional;

import com.alexu.cse223.labyrinth.domain.engine.GameSession;

/**
 * Repository contract for storing, retrieving, and removing active {@link GameSession}
 * instances by session ID.
 */
public interface GameRepository {

    /**
     * Stores or replaces a live {@link GameSession} keyed by its session ID.
     *
     * @param s non-null {@link GameSession} to store
     * @throws NullPointerException if {@code s} is {@code null}
     */
    void save(GameSession s);

    /**
     * Looks up a live {@link GameSession} by its unique session identifier.
     *
     * @param id session identifier to look up
     * @return {@link Optional} containing the matching session, or empty if none exists
     * @throws IllegalArgumentException if {@code id} is {@code null} or blank
     */
    Optional<GameSession> findById(String id);

    /**
     * Removes the {@link GameSession} with the given identifier if present (no-op if absent).
     *
     * @param id session identifier to remove
     * @throws IllegalArgumentException if {@code id} is {@code null} or blank
     */
    void delete(String id);
}
