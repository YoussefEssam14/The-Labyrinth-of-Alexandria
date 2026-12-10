package com.alexu.cse223.labyrinth.facade;

import java.util.ArrayList;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Objects;

import com.alexu.cse223.labyrinth.adapter.MazeSource;
import com.alexu.cse223.labyrinth.domain.creation.GameConfig;
import com.alexu.cse223.labyrinth.domain.creation.GameSessionBuilder;
import com.alexu.cse223.labyrinth.domain.engine.GameSession;
import com.alexu.cse223.labyrinth.domain.events.GameEvent;
import com.alexu.cse223.labyrinth.domain.events.HudSnapshot;
import com.alexu.cse223.labyrinth.domain.model.Direction;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.MazeSummary;
import com.alexu.cse223.labyrinth.domain.strategy.EnemyMovementStrategy;
import com.alexu.cse223.labyrinth.domain.strategy.LevelRegistry;
import com.alexu.cse223.labyrinth.repository.GameRegistry;

/**
 * Application facade coordinating game session creation, turn execution,
 * state queries, and maze retrieval across the repository and domain layers.
 */
public final class GameFacade {
    private final GameRegistry registry;
    private final LevelRegistry levels;

    /**
     * Constructs a facade backed by the given session/maze registry and difficulty registry.
     *
     * @param registry repository storing active sessions and registered maze sources
     * @param levels   registry mapping difficulty level IDs to enemy movement strategies
     * @throws NullPointerException if {@code registry} or {@code levels} is {@code null}
     */
    public GameFacade(GameRegistry registry, LevelRegistry levels) {
        this.registry = Objects.requireNonNull(registry, "registry must not be null");
        this.levels = Objects.requireNonNull(levels, "levels must not be null");
    }

    /**
     * Returns lightweight summaries for all registered mazes.
     *
     * @return unmodifiable list of available {@link MazeSummary} entries
     */
    public List<MazeSummary> listMazes() {
        List<MazeSummary> mazes = new ArrayList<>();
        for (int mazeId : registry.mazeIds()) {
            mazes.add(requireSource(mazeId).metadata());
        }
        return List.copyOf(mazes);
    }

    /**
     * Creates, stores, and returns the initial snapshot of a new game session.
     *
     * @param config session configuration specifying maze ID, level ID, and optional seed
     * @return initial {@link GameSnapshot} of the started session
     * @throws NullPointerException   if {@code config} is {@code null}
     * @throws NoSuchElementException if no maze exists for {@code config.getMazeId()}
     */
    public GameSnapshot startGame(GameConfig config) {
        Objects.requireNonNull(config, "config must not be null");
        Maze maze = requireSource(config.getMazeId()).load();
        EnemyMovementStrategy strategy = levels.strategyFor(config.getLevelId());
        GameSession session = new GameSessionBuilder().config(config).maze(maze).strategy(strategy).build();
        registry.save(session);
        return new GameSnapshot(session);
    }

    /**
     * Loads and returns the maze grid associated with {@code mazeId}.
     *
     * @param mazeId unique identifier of the registered maze
     * @return loaded {@link Maze}
     * @throws NoSuchElementException if no maze exists for {@code mazeId}
     */
    public Maze getMaze(int mazeId) {
        return requireSource(mazeId).load();
    }

    /**
     * Advances the specified game session by one turn in {@code direction}.
     *
     * @param gameId    unique identifier of the target game session
     * @param direction movement direction chosen for the hero
     * @return {@link TurnOutcome} containing the post-turn snapshot and emitted events
     * @throws NoSuchElementException if no session exists for {@code gameId}
     */
    public TurnOutcome move(String gameId, Direction direction) {
        GameSession session = requireSession(gameId);
        List<GameEvent> events = session.play(direction);
        return new TurnOutcome(new GameSnapshot(session), events);
    }

    /**
     * Retrieves the current HUD projection for an existing game session.
     *
     * @param gameId unique identifier of the target game session
     * @return current {@link HudSnapshot}
     * @throws NoSuchElementException if no session exists for {@code gameId}
     */
    public HudSnapshot getHud(String gameId) {
        return requireSession(gameId).getHudProjector().snapshot();
    }

    /**
     * Retrieves the current state snapshot of an existing game session.
     *
     * @param gameId unique identifier of the target game session
     * @return current {@link GameSnapshot}
     * @throws NoSuchElementException if no session exists for {@code gameId}
     */
    public GameSnapshot getGame(String gameId) {
        return new GameSnapshot(requireSession(gameId));
    }

    /**
     * Starts a fresh session using the configuration of an existing game and removes the old session.
     *
     * @param gameId unique identifier of the session to restart
     * @return initial {@link GameSnapshot} of the restarted session
     * @throws NoSuchElementException if no session exists for {@code gameId}
     */
    public GameSnapshot restart(String gameId) {
        GameSnapshot restarted = startGame(requireSession(gameId).getConfig());
        registry.delete(gameId);
        return restarted;
    }

    /**
     * Removes a game session from the registry if present.
     *
     * @param gameId unique identifier of the session to delete
     */
    public void deleteGame(String gameId) {
        registry.delete(gameId);
    }

    /**
     * Returns all available difficulty level identifiers in progression order.
     *
     * @return unmodifiable list of registered level IDs
     */
    public List<String> listLevels() {
        return levels.registeredLevels();
    }

    private GameSession requireSession(String gameId) {
        return registry.findById(gameId)
                .orElseThrow(() -> new NoSuchElementException("Game session not found: " + gameId));
    }

    private MazeSource requireSource(int mazeId) {
        return registry.maze(mazeId)
                .orElseThrow(() -> new NoSuchElementException("Maze not found: " + mazeId));
    }
}