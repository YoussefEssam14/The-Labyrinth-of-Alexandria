package com.alexu.cse223.labyrinth.domain.model;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * Mutable runtime state of an active game session, tracking the {@link Maze}, {@link Hero},
 * patrolling {@link Enemy} instances, active {@link Gem}s, turn count, {@link GameStatus},
 * and elapsed session duration.
 */
public class GameState {
    private final Maze maze;
    private final Hero hero;
    private final List<Enemy> enemies;
    private final List<Gem> gems;
    private int turn;
    private GameStatus status;
    private final Instant startedAt;

    /**
     * Creates a new game state in {@link GameStatus#IN_PROGRESS} at turn {@code 0}
     * with no active gems and a defensive copy of {@code enemies}.
     *
     * @param maze    the {@link Maze} grid being played
     * @param hero    the player-controlled {@link Hero}
     * @param enemies initial list of patrolling {@link Enemy} instances
     */
    public GameState(Maze maze, Hero hero, List<Enemy> enemies) {
        this.maze = maze;
        this.hero = hero;
        this.enemies = new ArrayList<>(enemies);
        this.gems = new ArrayList<>();
        this.turn = 0;
        this.status = GameStatus.IN_PROGRESS;
        this.startedAt = Instant.now();
    }

    /**
     * Builds a {@link Score} summary from current hero stats, turn count, and
     * elapsed time since {@code startedAt}.
     *
     * @return populated {@link Score}
     */
    public Score score() {
        return new Score(
                hero.getGemsCollected(),
                turn,
                hero.getLives(),
                Duration.between(startedAt, Instant.now()));
    }

    /**
     * Finds an enemy currently occupying {@code p}.
     *
     * @param p grid coordinate to check
     * @return {@link Optional} containing the enemy at {@code p}, or empty if none
     */
    public Optional<Enemy> enemyAt(Position p) {
        for (Enemy e : enemies) {
            if (e.getPosition().equals(p)) {
                return Optional.of(e);
            }
        }
        return Optional.empty();
    }

    /**
     * Finds a gem currently lying on {@code p}.
     *
     * @param p grid coordinate to check
     * @return {@link Optional} containing the gem at {@code p}, or empty if none
     */
    public Optional<Gem> gemAt(Position p) {
        for (Gem g : gems) {
            if (g.getPosition().equals(p)) {
                return Optional.of(g);
            }
        }

        return Optional.empty();
    }

    /**
     * Advances the turn counter by one after a valid hero move.
     */
    public void incrementTurn() {
        this.turn++;
    }

    /**
     * Returns the maze grid for this session.
     *
     * @return immutable {@link Maze}
     */
    public Maze getMaze() {
        return maze;
    }

    /**
     * Returns the player-controlled hero for this session.
     *
     * @return {@link Hero}
     */
    public Hero getHero() {
        return hero;
    }

    /**
     * Returns the mutable list of patrolling enemies.
     *
     * @return list of {@link Enemy} instances
     */
    public List<Enemy> getEnemies() {
        return enemies;
    }

    /**
     * Returns the mutable list of active gems on the board.
     *
     * @return list of {@link Gem} instances
     */
    public List<Gem> getGems() {
        return gems;
    }

    /**
     * Returns the number of valid turns completed (starts at {@code 0}).
     *
     * @return current turn count
     */
    public int getTurn() {
        return turn;
    }

    /**
     * Returns the current lifecycle status ({@code IN_PROGRESS}, {@code WON}, or
     * {@code LOST}).
     *
     * @return current {@link GameStatus}
     */
    public GameStatus getStatus() {
        return status;
    }

    /**
     * Updates the lifecycle status of this game session.
     *
     * @param status new {@link GameStatus}
     */
    public void setStatus(GameStatus status) {
        this.status = status;
    }

    /**
     * Returns the UTC timestamp recorded when this session started.
     *
     * @return start {@link Instant}
     */
    public Instant getStartedAt() {
        return startedAt;
    }
}
