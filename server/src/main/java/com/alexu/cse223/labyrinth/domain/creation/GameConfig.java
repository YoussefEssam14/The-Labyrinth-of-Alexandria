package com.alexu.cse223.labyrinth.domain.creation;

/**
 * Immutable configuration value object specifying the maze, difficulty level, RNG seed,
 * and entity-spawning parameters for a game session.
 */
public final class GameConfig {
    private final int mazeId;
    private final String levelId;
    private final long seed;
    private final double gemProbability;
    private final int maxGems;
    private final int enemyCount;

    /**
     * Creates a game configuration with default spawning parameters
     * ({@code gemProbability = 0.15}, {@code maxGems = 3}, {@code enemyCount = 2}).
     *
     * @param mazeId  catalogue identifier of the selected maze
     * @param levelId difficulty level identifier (e.g., {@code "EASY"}, {@code "MEDIUM"}, {@code "HARD"})
     * @param seed    RNG seed for deterministic replay
     * @throws IllegalArgumentException if {@code levelId} is {@code null} or blank
     */
    public GameConfig(int mazeId, String levelId, long seed) {
        this(mazeId, levelId, seed, 0.15, 3, 2);
    }

    /**
     * Creates a game configuration with explicit values for all session parameters.
     *
     * @param mazeId         catalogue identifier of the selected maze
     * @param levelId        difficulty level identifier (e.g., {@code "EASY"}, {@code "MEDIUM"}, {@code "HARD"})
     * @param seed           RNG seed for deterministic replay
     * @param gemProbability per-turn gem spawn probability in {@code [0.0, 1.0]}
     * @param maxGems        maximum concurrent gems allowed on the board ({@code >= 0})
     * @param enemyCount     number of patrolling enemies to spawn ({@code >= 2})
     * @throws IllegalArgumentException if {@code levelId} is {@code null} or blank,
     *                                  {@code gemProbability} is outside {@code [0.0, 1.0]},
     *                                  {@code maxGems < 0}, or {@code enemyCount < 2}
     */
    public GameConfig(int mazeId, String levelId, long seed, double gemProbability, int maxGems, int enemyCount) {
        if (levelId == null || levelId.isBlank()) {
            throw new IllegalArgumentException("levelId must not be null or blank");
        }
        if (Double.isNaN(gemProbability) || gemProbability < 0.0 || gemProbability > 1.0) {
            throw new IllegalArgumentException("gemProbability must be in [0.0, 1.0]");
        }
        if (maxGems < 0) {
            throw new IllegalArgumentException("maxGems must be >= 0");
        }
        if (enemyCount < 2) {
            throw new IllegalArgumentException("enemyCount must be >= 2");
        }
        this.mazeId = mazeId;
        this.levelId = levelId;
        this.seed = seed;
        this.gemProbability = gemProbability;
        this.maxGems = maxGems;
        this.enemyCount = enemyCount;
    }

    /**
     * Returns the catalogue identifier of the selected maze.
     *
     * @return maze ID
     */
    public int getMazeId() {
        return mazeId;
    }

    /**
     * Returns the difficulty level key used to resolve the enemy movement strategy.
     *
     * @return level ID (e.g., {@code "EASY"}, {@code "MEDIUM"}, {@code "HARD"})
     */
    public String getLevelId() {
        return levelId;
    }

    /**
     * Returns the RNG seed for deterministic replay of enemy movement and gem
     * spawning.
     *
     * @return RNG seed
     */
    public long getSeed() {
        return seed;
    }

    /**
     * Returns per-turn gem spawn probability {@code p} in {@code [0.0, 1.0]}.
     *
     * @return gem spawn probability
     */
    public double getGemProbability() {
        return gemProbability;
    }

    /**
     * Returns maximum number of concurrent gems {@code G} allowed on the board.
     *
     * @return max concurrent gems
     */
    public int getMaxGems() {
        return maxGems;
    }

    /**
     * Returns number of patrolling enemies to spawn (at least 2 per spec).
     *
     * @return enemy count
     */
    public int getEnemyCount() {
        return enemyCount;
    }
}
