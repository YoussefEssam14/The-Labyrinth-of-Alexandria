package com.alexu.cse223.labyrinth.repository;

import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

import com.alexu.cse223.labyrinth.adapter.MazeSource;
import com.alexu.cse223.labyrinth.domain.engine.GameSession;

/**
 * Thread-safe singleton {@link GameRepository} implementation that stores active
 * {@link GameSession} instances and the catalogue of available {@link MazeSource} definitions.
 */
public class GameRegistry implements GameRepository {
    private static volatile GameRegistry instance;

    private final ConcurrentMap<String, GameSession> sessions = new ConcurrentHashMap<>();
    private final ConcurrentMap<Integer, MazeSource> catalogue = new ConcurrentHashMap<>();

    private GameRegistry() {
    }

    /**
     * Returns the single shared {@link GameRegistry} instance using thread-safe
     * double-checked locking.
     *
     * @return singleton {@link GameRegistry} instance
     */
    public static GameRegistry getInstance() {
        GameRegistry result = instance;
        if (result == null) {
            synchronized (GameRegistry.class) {
                result = instance;
                if (result == null) {
                    result = new GameRegistry();
                    instance = result;
                }
            }
        }
        return result;
    }

    /**
     * {@inheritDoc}
     */
    @Override
    public void save(GameSession s) {
        Objects.requireNonNull(s, "session must not be null");
        sessions.put(s.getId(), s);
    }

    /**
     * {@inheritDoc}
     */
    @Override
    public Optional<GameSession> findById(String id) {
        requireNonBlank(id, "id");
        return Optional.ofNullable(sessions.get(id));
    }

    /**
     * {@inheritDoc}
     */
    @Override
    public void delete(String id) {
        requireNonBlank(id, "id");
        sessions.remove(id);
    }

    /**
     * Registers or replaces a {@link MazeSource} in the maze catalogue under {@code src.id()}.
     *
     * @param src non-null {@link MazeSource} with a positive identifier
     * @throws NullPointerException     if {@code src} is {@code null}
     * @throws IllegalArgumentException if {@code src.id() <= 0}
     */
    public void registerMaze(MazeSource src) {
        Objects.requireNonNull(src, "maze source must not be null");
        int mazeId = src.id();
        if (mazeId <= 0) {
            throw new IllegalArgumentException("maze id must be positive: " + mazeId);
        }
        catalogue.put(mazeId, src);
    }

    /**
     * Looks up a registered {@link MazeSource} in the catalogue by its numeric identifier.
     *
     * @param id maze identifier to look up
     * @return {@link Optional} containing the matching {@link MazeSource}, or empty if absent
     */
    public Optional<MazeSource> maze(int id) {
        return Optional.ofNullable(catalogue.get(id));
    }

    /**
     * Returns an unmodifiable list of all registered maze identifiers in the catalogue.
     *
     * @return unmodifiable list of numeric maze IDs
     */
    public List<Integer> mazeIds() {
        return List.copyOf(catalogue.keySet());
    }

    void clear() {
        sessions.clear();
        catalogue.clear();
    }

    private static void requireNonBlank(String value, String name) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(name + " must not be null or blank");
        }
    }
}
