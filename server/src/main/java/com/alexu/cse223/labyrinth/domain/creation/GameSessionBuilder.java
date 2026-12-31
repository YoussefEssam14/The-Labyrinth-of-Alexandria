package com.alexu.cse223.labyrinth.domain.creation;

import java.util.List;
import java.util.Objects;
import java.util.UUID;

import com.alexu.cse223.labyrinth.domain.engine.GameEngine;
import com.alexu.cse223.labyrinth.domain.engine.GameSession;
import com.alexu.cse223.labyrinth.domain.engine.GemSpawner;
import com.alexu.cse223.labyrinth.domain.engine.RandomSource;
import com.alexu.cse223.labyrinth.domain.engine.SeededRandomSource;
import com.alexu.cse223.labyrinth.domain.events.GameEventLog;
import com.alexu.cse223.labyrinth.domain.events.GameEventPublisher;
import com.alexu.cse223.labyrinth.domain.events.HudProjector;
import com.alexu.cse223.labyrinth.domain.model.Enemy;
import com.alexu.cse223.labyrinth.domain.model.GameState;
import com.alexu.cse223.labyrinth.domain.model.Hero;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.strategy.EnemyMovementStrategy;

/**
 * Fluent builder that assembles a fully wired {@link GameSession} from a {@link GameConfig},
 * a validated {@link Maze}, and an {@link EnemyMovementStrategy}.
 */
public class GameSessionBuilder {
    private GameConfig config;
    private Maze maze;
    private EnemyMovementStrategy strategy;
    private CellContentFactory contentFactory = new DefaultCellContentFactory();

    /**
     * Sets the game configuration (player name, level, seed, gem rate, enemy
     * count).
     *
     * @param c non-null {@link GameConfig}
     * @return this builder for chaining
     * @throws NullPointerException if {@code c} is {@code null}
     */
    public GameSessionBuilder config(GameConfig c) {
        Objects.requireNonNull(c, "GameConfig must not be null");
        config = c;
        return this;
    }

    /**
     * Sets the validated {@link Maze} for the session.
     *
     * @param m non-null {@link Maze}
     * @return this builder for chaining
     * @throws NullPointerException if {@code m} is {@code null}
     */
    public GameSessionBuilder maze(Maze m) {
        Objects.requireNonNull(m, "Maze must not be null");
        maze = m;
        return this;
    }

    /**
     * Sets the enemy movement strategy selected for the session's difficulty level.
     *
     * @param s non-null {@link EnemyMovementStrategy}
     * @return this builder for chaining
     * @throws NullPointerException if {@code s} is {@code null}
     */
    public GameSessionBuilder strategy(EnemyMovementStrategy s) {
        Objects.requireNonNull(s, "EnemyMovementStrategy must not be null");
        strategy = s;
        return this;
    }

    /**
     * Sets the {@link CellContentFactory} used to spawn enemies and gems for the session.
     * Defaults to {@link DefaultCellContentFactory} when not explicitly configured.
     *
     * @param f non-null {@link CellContentFactory}
     * @return this builder for chaining
     * @throws NullPointerException if {@code f} is {@code null}
     */
    public GameSessionBuilder contentFactory(CellContentFactory f) {
        Objects.requireNonNull(f, "CellContentFactory must not be null");
        contentFactory = f;
        return this;
    }

    /**
     * Assembles a ready-to-play {@link GameSession} with seeded randomness, spawned
     * enemies,
     * initial {@link com.alexu.cse223.labyrinth.domain.model.GameState}, event
     * publisher,
     * {@link com.alexu.cse223.labyrinth.domain.events.HudProjector}, and
     * {@link com.alexu.cse223.labyrinth.domain.engine.GameEngine}.
     *
     * @return fully wired {@link GameSession}
     * @throws IllegalStateException if {@code config}, {@code maze}, or
     *                               {@code strategy} is missing
     */
    public GameSession build() {
        if (config == null || maze == null || strategy == null) {
            throw new IllegalStateException("config, maze, and strategy must all be set");
        }

        RandomSource random = new SeededRandomSource(config.getSeed());
        CellContentFactory factory = contentFactory;

        Hero hero = new Hero(maze.getEntrance());
        List<Enemy> enemies = factory.createEnemies(maze, config.getEnemyCount(), random);
        GameState state = new GameState(maze, hero, enemies);

        GemSpawner spawner = new GemSpawner(config.getGemProbability(), config.getMaxGems(), factory);
        GameEventPublisher publisher = new GameEventPublisher();

        HudProjector hud = new HudProjector(maze, hero.getLives(), hero.getPosition(), config.getLevelId());
        publisher.subscribe(hud);
        publisher.subscribe(new GameEventLog());

        GameEngine engine = new GameEngine(strategy, spawner, random);
        String id = UUID.randomUUID().toString();

        return new GameSession(id, config, state, engine, publisher, hud);
    }
}
