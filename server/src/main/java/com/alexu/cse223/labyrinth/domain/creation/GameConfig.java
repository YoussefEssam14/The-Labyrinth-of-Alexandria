package com.alexu.cse223.labyrinth.domain.creation;

public class GameConfig {
    private String playerName;
    private String mazeId;
    private String levelId;
    private long seed;
    private double gemProbability;
    private int maxGems;
    private int enemyCount;

    /**
     * Returns the display name of the player starting the session.
     *
     * @return player name
     */
    public String getPlayerName() {
        return playerName;
    }

    /**
     * Sets the display name of the player starting the session.
     *
     * @param playerName player name
     */
    public void setPlayerName(String playerName) {
        this.playerName = playerName;
    }

    /**
     * Returns the catalogue identifier of the selected maze.
     *
     * @return maze ID
     */
    public String getMazeId() {
        return mazeId;
    }

    /**
     * Sets the catalogue identifier of the maze to load.
     *
     * @param mazeId maze ID
     */
    public void setMazeId(String mazeId) {
        this.mazeId = mazeId;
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
     * Sets the difficulty level key governing enemy movement.
     *
     * @param levelId level ID
     */
    public void setLevelId(String levelId) {
        this.levelId = levelId;
    }

    /**
     * Returns the RNG seed for deterministic replay of enemy movement and gem spawning.
     *
     * @return RNG seed
     */
    public long getSeed() {
        return seed;
    }

    /**
     * Sets the RNG seed for deterministic replay.
     *
     * @param seed RNG seed
     */
    public void setSeed(long seed) {
        this.seed = seed;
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
     * Sets per-turn gem spawn probability {@code p}.
     *
     * @param gemProbability probability in {@code [0.0, 1.0]}
     */
    public void setGemProbability(double gemProbability) {
        this.gemProbability = gemProbability;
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
     * Sets maximum number of concurrent gems {@code G} allowed on the board.
     *
     * @param maxGems non-negative gem cap
     */
    public void setMaxGems(int maxGems) {
        this.maxGems = maxGems;
    }

    /**
     * Returns number of patrolling enemies to spawn (at least 2 per spec).
     *
     * @return enemy count
     */
    public int getEnemyCount() {
        return enemyCount;
    }

    /**
     * Sets number of patrolling enemies to spawn.
     *
     * @param enemyCount enemy count (at least 2)
     */
    public void setEnemyCount(int enemyCount) {
        this.enemyCount = enemyCount;
    }
}
