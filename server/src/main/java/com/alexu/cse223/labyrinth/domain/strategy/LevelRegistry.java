package com.alexu.cse223.labyrinth.domain.strategy;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Thread-safe registry mapping case-insensitive difficulty level identifiers to
 * {@link EnemyMovementStrategy} implementations.
 */
public class LevelRegistry {
    private final Map<String, EnemyMovementStrategy> strategies = new ConcurrentHashMap<>();

    /**
     * Creates a level registry pre-populated with the standard difficulty levels:
     * {@code "EASY"} ({@link RandomWalkStrategy}), {@code "MEDIUM"}
     * ({@link GreedyChaseStrategy}), and {@code "HARD"} ({@link ShortestPathChaseStrategy}).
     */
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

    /**
     * Returns an unmodifiable list of all registered difficulty level identifiers,
     * ordered by standard difficulty progression followed by any custom levels alphabetically.
     *
     * @return unmodifiable list of normalized level IDs
     */
    public List<String> registeredLevels() {
        List<String> defaultOrder = List.of("EASY", "MEDIUM", "HARD");
        return strategies.keySet().stream()
                .sorted(Comparator.comparingInt((String id) -> {
                    int index = defaultOrder.indexOf(id);
                    return index >= 0 ? index : Integer.MAX_VALUE;
                }).thenComparing(Comparator.naturalOrder()))
                .toList();
    }

    private static String normalize(String levelId) {
        return levelId.trim().toUpperCase(Locale.ROOT);
    }
}
