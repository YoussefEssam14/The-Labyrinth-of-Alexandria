package com.alexu.cse223.labyrinth.domain.strategy;

import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;

public class LevelRegistry {
    private final Map<String, EnemyMovementStrategy> strategies = new ConcurrentHashMap<>();

    public LevelRegistry() {
        register("EASY", new RandomWalkStrategy());
        register("MEDIUM", new GreedyChaseStrategy());
        register("HARD", new ShortestPathChaseStrategy());
    }

    /**
     * Registers or replaces the {@link EnemyMovementStrategy} associated with {@code levelId}.
     * Level identifiers are normalized to trimmed uppercase so lookups are case-insensitive.
     *
     * @param levelId non-blank difficulty level identifier (e.g., {@code "EASY"}, {@code "NIGHTMARE"})
     * @param s       non-null movement strategy to bind to {@code levelId}
     * @throws NullPointerException     if {@code levelId} or {@code s} is {@code null}
     * @throws IllegalArgumentException if {@code levelId} is blank
     */
    public void register(String levelId, EnemyMovementStrategy s) {
        Objects.requireNonNull(levelId, "levelId must not be null");
        Objects.requireNonNull(s, "strategy must not be null");
        if (levelId.isBlank()) {
            throw new IllegalArgumentException("levelId must not be blank");
        }
        strategies.put(normalize(levelId), s);
    }

    /**
     * Resolves the registered {@link EnemyMovementStrategy} for {@code levelId} (case-insensitive).
     *
     * @param levelId difficulty level identifier to look up
     * @return the registered {@link EnemyMovementStrategy}
     * @throws IllegalArgumentException if {@code levelId} is null, blank, or not registered
     */
    public EnemyMovementStrategy strategyFor(String levelId) {
        if (levelId == null || levelId.isBlank()) {
            throw new IllegalArgumentException("levelId must not be null or blank");
        }
        EnemyMovementStrategy strategy = strategies.get(normalize(levelId));
        if (strategy == null) {
            throw new IllegalArgumentException("Unknown difficulty level: " + levelId);
        }
        return strategy;
    }

    private static String normalize(String levelId) {
        return levelId.trim().toUpperCase(Locale.ROOT);
    }
}
