package com.alexu.cse223.labyrinth.facade;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

import com.alexu.cse223.labyrinth.domain.engine.GameSession;
import com.alexu.cse223.labyrinth.domain.model.Enemy;
import com.alexu.cse223.labyrinth.domain.model.GameStatus;
import com.alexu.cse223.labyrinth.domain.model.Gem;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.model.Score;

/**
 * Immutable point-in-time view of an active or completed {@link GameSession}.
 * Safely exposes session metadata, entity coordinates, and final score to outer layers
 * without leaking mutable domain state.
 */
public final class GameSnapshot {
    private final String gameId;
    private final String levelId;
    private final GameStatus status;
    private final int turn;
    private final Position heroPosition;
    private final int lives;
    private final List<Position> enemies;
    private final List<Position> gems;
    private final Score score;

    /**
     * Captures an immutable snapshot of {@code session}'s current state.
     *
     * @param session active or finished game session to snapshot
     * @throws NullPointerException if {@code session} is {@code null}
     */
    public GameSnapshot(GameSession session) {
        Objects.requireNonNull(session, "session must not be null");
        gameId = session.getId();
        levelId = session.getConfig().getLevelId();
        status = session.getState().getStatus();
        turn = session.getState().getTurn();
        heroPosition = session.getState().getHero().getPosition();
        lives = session.getState().getHero().getLives();

        List<Position> enemyPositions = new ArrayList<>();
        for (Enemy enemy : session.getState().getEnemies()) {
            enemyPositions.add(enemy.getPosition());
        }
        enemies = List.copyOf(enemyPositions);

        List<Position> gemPositions = new ArrayList<>();
        for (Gem gem : session.getState().getGems()) {
            gemPositions.add(gem.getPosition());
        }
        gems = List.copyOf(gemPositions);

        score = (status == GameStatus.IN_PROGRESS) ? null : session.getState().score();
    }

    /**
     * Returns the unique identifier of this game session.
     *
     * @return game session ID
     */
    public String getGameId() {
        return gameId;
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
     * Returns current lifecycle status ({@code IN_PROGRESS}, {@code WON}, or {@code LOST}).
     *
     * @return current {@link GameStatus}
     */
    public GameStatus getStatus() {
        return status;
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
     * Returns the hero's current grid coordinate.
     *
     * @return hero {@link Position}
     */
    public Position getHeroPosition() {
        return heroPosition;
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
     * Returns current grid coordinates of all patrolling enemies.
     *
     * @return unmodifiable list of enemy {@link Position}s
     */
    public List<Position> getEnemies() {
        return enemies;
    }

    /**
     * Returns grid coordinates of all active uncollected gems.
     *
     * @return unmodifiable list of gem {@link Position}s
     */
    public List<Position> getGems() {
        return gems;
    }

    /**
     * Returns final score summary when finished, or {@code null} while {@code IN_PROGRESS}.
     *
     * @return {@link Score} summary, or {@code null} while active
     */
    public Score getScore() {
        return score;
    }
}