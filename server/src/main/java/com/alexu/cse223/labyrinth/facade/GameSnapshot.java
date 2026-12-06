package com.alexu.cse223.labyrinth.facade;

import java.util.List;

import com.alexu.cse223.labyrinth.domain.model.GameStatus;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.model.Score;

public class GameSnapshot {
    private String gameId;
    private String levelId;
    private GameStatus status;
    private int turn;
    private Position heroPosition;
    private int lives;
    private List<Position> enemies;
    private List<Position> gems;
    private Score score;

    /**
     * Returns the unique identifier of this game session.
     *
     * @return game session ID
     */
    public String getGameId() {
        return gameId;
    }

    /**
     * Sets the unique identifier of this game session.
     *
     * @param gameId game session ID
     */
    public void setGameId(String gameId) {
        this.gameId = gameId;
    }

    /**
     * Returns the active difficulty level identifier.
     *
     * @return level ID
     */
    public String getLevelId() {
        return levelId;
    }

    /**
     * Sets the active difficulty level identifier.
     *
     * @param levelId level ID
     */
    public void setLevelId(String levelId) {
        this.levelId = levelId;
    }

    /**
     * Returns current lifecycle status ({@code IN_PROGRESS}, {@code WON}, or {@code LOST}).
     *
     * @return current {@link GameStatus}
     */
    public GameStatus getStatus() {
        return status;
    }

    /**
     * Sets lifecycle status for this snapshot.
     *
     * @param status current {@link GameStatus}
     */
    public void setStatus(GameStatus status) {
        this.status = status;
    }

    /**
     * Returns number of valid turns completed so far.
     *
     * @return turn count
     */
    public int getTurn() {
        return turn;
    }

    /**
     * Sets turn count for this snapshot.
     *
     * @param turn turn count
     */
    public void setTurn(int turn) {
        this.turn = turn;
    }

    /**
     * Returns the hero's current grid coordinate.
     *
     * @return hero {@link Position}
     */
    public Position getHeroPosition() {
        return heroPosition;
    }

    /**
     * Sets the hero's current grid coordinate.
     *
     * @param heroPosition hero {@link Position}
     */
    public void setHeroPosition(Position heroPosition) {
        this.heroPosition = heroPosition;
    }

    /**
     * Returns the hero's remaining lives.
     *
     * @return remaining lives
     */
    public int getLives() {
        return lives;
    }

    /**
     * Sets the hero's remaining lives.
     *
     * @param lives remaining lives
     */
    public void setLives(int lives) {
        this.lives = lives;
    }

    /**
     * Returns current grid coordinates of all patrolling enemies.
     *
     * @return list of enemy {@link Position}s
     */
    public List<Position> getEnemies() {
        return enemies;
    }

    /**
     * Sets current grid coordinates of all patrolling enemies.
     *
     * @param enemies list of enemy {@link Position}s
     */
    public void setEnemies(List<Position> enemies) {
        this.enemies = enemies;
    }

    /**
     * Returns grid coordinates of all active uncollected gems.
     *
     * @return list of gem {@link Position}s
     */
    public List<Position> getGems() {
        return gems;
    }

    /**
     * Sets grid coordinates of all active uncollected gems.
     *
     * @param gems list of gem {@link Position}s
     */
    public void setGems(List<Position> gems) {
        this.gems = gems;
    }

    /**
     * Returns final score summary when finished, or {@code null} while {@code IN_PROGRESS}.
     *
     * @return {@link Score} summary, or {@code null} while active
     */
    public Score getScore() {
        return score;
    }

    /**
     * Sets final score summary for this snapshot.
     *
     * @param score {@link Score} summary, or {@code null} while active
     */
    public void setScore(Score score) {
        this.score = score;
    }
}
