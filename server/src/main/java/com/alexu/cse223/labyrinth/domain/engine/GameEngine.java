package com.alexu.cse223.labyrinth.domain.engine;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

import com.alexu.cse223.labyrinth.domain.events.GameEndedEvent;
import com.alexu.cse223.labyrinth.domain.events.GameEvent;
import com.alexu.cse223.labyrinth.domain.events.GameEventPublisher;
import com.alexu.cse223.labyrinth.domain.events.GemCollectedEvent;
import com.alexu.cse223.labyrinth.domain.events.HeroMovedEvent;
import com.alexu.cse223.labyrinth.domain.events.LifeLossCause;
import com.alexu.cse223.labyrinth.domain.events.LifeLostEvent;
import com.alexu.cse223.labyrinth.domain.events.TeleportedThroughLoopholeEvent;
import com.alexu.cse223.labyrinth.domain.model.Cell;
import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Direction;
import com.alexu.cse223.labyrinth.domain.model.Enemy;
import com.alexu.cse223.labyrinth.domain.model.GameState;
import com.alexu.cse223.labyrinth.domain.model.GameStatus;
import com.alexu.cse223.labyrinth.domain.model.Gem;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.strategy.EnemyMovementStrategy;

/**
 * Executes single-turn game rules, resolving hero movement, tile effects,
 * enemy movement, collisions, gem spawning, and win/loss conditions.
 */
public class GameEngine {
    private final EnemyMovementStrategy strategy;
    private final GemSpawner spawner;
    private final GameEventPublisher publisher;
    private final RandomSource random;

    /**
     * Constructs a game engine with its required movement strategy, gem spawner,
     * event publisher, and random source.
     *
     * @param strategy  non-null {@link EnemyMovementStrategy} governing enemy movement
     * @param spawner   non-null {@link GemSpawner} controlling probabilistic gem spawns
     * @param publisher non-null {@link GameEventPublisher} associated with the engine
     * @param random    non-null {@link RandomSource} supplying deterministic or pseudorandom rolls
     * @throws NullPointerException if any argument is {@code null}
     */
    public GameEngine(
            EnemyMovementStrategy strategy,
            GemSpawner spawner,
            GameEventPublisher publisher,
            RandomSource random) {
        this.strategy = Objects.requireNonNull(strategy, "strategy must not be null");
        this.spawner = Objects.requireNonNull(spawner, "spawner must not be null");
        this.publisher = Objects.requireNonNull(publisher, "publisher must not be null");
        this.random = Objects.requireNonNull(random, "random must not be null");
    }

    /**
     * Advances {@code state} by one turn in {@code direction} and returns all
     * resulting {@link GameEvent}s in chronological order.
     *
     * @param gameId    non-null session identifier attached to emitted events
     * @param state     non-null mutable {@link GameState} to advance
     * @param direction non-null movement {@link Direction} requested for the hero
     * @return chronological list of {@link GameEvent}s emitted during the turn
     * @throws NullPointerException     if any argument is {@code null}
     * @throws IllegalStateException    if the game is already finished ({@code state.getStatus() != IN_PROGRESS})
     * @throws IllegalArgumentException if the target cell is out of bounds or a {@link CellType#WALL}
     */
    public List<GameEvent> playTurn(String gameId, GameState state, Direction direction) {
        Objects.requireNonNull(gameId, "gameId must not be null");
        Objects.requireNonNull(state, "state must not be null");
        Objects.requireNonNull(direction, "direction must not be null");

        if (state.getStatus() != GameStatus.IN_PROGRESS) {
            throw new IllegalStateException("Game is already finished: " + state.getStatus());
        }

        List<GameEvent> turnEvents = new ArrayList<>();
        moveHero(gameId, state, direction, turnEvents);
        applyCellEffects(gameId, state, turnEvents);
        if (state.getStatus() != GameStatus.IN_PROGRESS) {
            return turnEvents;
        }

        moveEnemies(state);
        solveCollisions(gameId, state, turnEvents);
        if (state.getStatus() != GameStatus.IN_PROGRESS) {
            return turnEvents;
        }

        spawnGem(state);
        return turnEvents;
    }

    private void moveHero(String gameId, GameState state, Direction direction, List<GameEvent> turnEvents) {
        Position from = state.getHero().getPosition();
        Position to = from.step(direction);
        if (!state.getMaze().inBounds(to) || state.getMaze().cellAt(to).getType() == CellType.WALL) {
            throw new IllegalArgumentException("Illegal move to " + to);
        }
        state.getHero().moveTo(to);
        state.incrementTurn();
        turnEvents.add(new HeroMovedEvent(gameId, state.getTurn(), from, to));
    }

    private void applyCellEffects(String gameId, GameState state, List<GameEvent> turnEvents) {
        Position initialPosition = state.getHero().getPosition();
        Cell cell = state.getMaze().cellAt(initialPosition);
        switch (cell.getType()) {
            case WELL:
                state.getHero().loseLife(state.getMaze().getEntrance());
                turnEvents.add(new LifeLostEvent(
                        gameId, state.getTurn(), LifeLossCause.WELL, state.getHero().getLives()));
                if (state.getHero().getLives() <= 0) {
                    state.setStatus(GameStatus.LOST);
                    turnEvents.add(new GameEndedEvent(gameId, state.getTurn(), GameStatus.LOST, state.score()));
                }
                break;
            case EXIT:
                state.setStatus(GameStatus.WON);
                turnEvents.add(new GameEndedEvent(gameId, state.getTurn(), GameStatus.WON, state.score()));
                return;
            case LOOPHOLE:
                Position teleportingPosition = cell.getPartner();
                state.getHero().moveTo(teleportingPosition);
                turnEvents.add(new TeleportedThroughLoopholeEvent(
                        gameId, state.getTurn(), initialPosition, teleportingPosition));
                break;
            default:
                for (Gem gem : state.getGems()) {
                    if (gem.getPosition().equals(initialPosition)) {
                        state.getGems().remove(gem);
                        state.getHero().collectGem();
                        turnEvents.add(new GemCollectedEvent(
                                gameId, state.getTurn(), initialPosition, state.getHero().getLives()));
                        break;
                    }
                }
                solveCollisions(gameId, state, turnEvents);
                break;
        }
    }

    private void moveEnemies(GameState state) {
        for (Enemy enemy : state.getEnemies()) {
            enemy.moveTo(strategy.nextPosition(enemy, state, random));
        }
    }

    private void solveCollisions(String gameId, GameState state, List<GameEvent> turnEvents) {
        for (Enemy enemy : state.getEnemies()) {
            if (enemy.getPosition().equals(state.getHero().getPosition())) {
                state.getHero().loseLife(state.getMaze().getEntrance());
                turnEvents.add(new LifeLostEvent(
                        gameId, state.getTurn(), LifeLossCause.ENEMY_CONTACT, state.getHero().getLives()));
                if (state.getHero().getLives() <= 0) {
                    state.setStatus(GameStatus.LOST);
                    turnEvents.add(new GameEndedEvent(gameId, state.getTurn(), GameStatus.LOST, state.score()));
                }
                break;
            }
        }
    }

    private void spawnGem(GameState state) {
        spawner.maybeSpawn(state, random);
    }
}