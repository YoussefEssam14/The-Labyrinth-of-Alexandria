package com.alexu.cse223.labyrinth.domain.engine;

import java.util.List;
import java.util.Objects;

import com.alexu.cse223.labyrinth.domain.creation.GameConfig;
import com.alexu.cse223.labyrinth.domain.events.GameEvent;
import com.alexu.cse223.labyrinth.domain.events.GameEventPublisher;
import com.alexu.cse223.labyrinth.domain.events.HudProjector;
import com.alexu.cse223.labyrinth.domain.model.Direction;
import com.alexu.cse223.labyrinth.domain.model.GameState;

/**
 * Aggregates the runtime state, rules engine, configuration, event publisher,
 * and HUD projector for a single active or completed game session.
 */
public class GameSession {
    private final String id;
    private final GameConfig config;
    private final GameState state;
    private final GameEngine engine;
    private final GameEventPublisher publisher;
    private final HudProjector hudProjector;

    /**
     * Constructs a new game session binding its state to its execution engine and event pipeline.
     *
     * @param id           non-blank unique session identifier
     * @param config       non-null {@link GameConfig} used to initialize this session
     * @param state        non-null mutable {@link GameState} for this session
     * @param engine       non-null {@link GameEngine} governing turn resolution
     * @param publisher    non-null {@link GameEventPublisher} dispatching turn events to observers
     * @param hudProjector non-null {@link HudProjector} maintaining the session's HUD snapshot
     * @throws NullPointerException     if any argument is {@code null}
     * @throws IllegalArgumentException if {@code id} is blank
     */
    public GameSession(
            String id,
            GameConfig config,
            GameState state,
            GameEngine engine,
            GameEventPublisher publisher,
            HudProjector hudProjector) {
        Objects.requireNonNull(id, "id must not be null");
        if (id.isBlank()) {
            throw new IllegalArgumentException("id must not be blank");
        }
        this.id = id;
        this.config = Objects.requireNonNull(config, "config must not be null");
        this.state = Objects.requireNonNull(state, "state must not be null");
        this.engine = Objects.requireNonNull(engine, "engine must not be null");
        this.publisher = Objects.requireNonNull(publisher, "publisher must not be null");
        this.hudProjector = Objects.requireNonNull(hudProjector, "hudProjector must not be null");
    }

    /**
     * Advances the session by one turn in the specified {@link Direction} and publishes
     * all resulting {@link GameEvent}s to subscribed observers.
     *
     * @param direction non-null movement {@link Direction} requested by the player
     * @return an unmodifiable list of {@link GameEvent}s emitted during the turn
     * @throws NullPointerException if {@code direction} is {@code null}
     */
    public List<GameEvent> play(Direction direction) {
        Objects.requireNonNull(direction, "direction must not be null");
        List<GameEvent> events = engine.playTurn(id, state, direction);
        for (GameEvent event : events) {
            publisher.publish(event);
        }
        return List.copyOf(events);
    }

    /**
     * Returns the unique identifier of this game session.
     *
     * @return session identifier
     */
    public String getId() {
        return id;
    }

    /**
     * Returns the configuration associated with this game session.
     *
     * @return session {@link GameConfig}
     */
    public GameConfig getConfig() {
        return config;
    }

    /**
     * Returns the current mutable state of this game session.
     *
     * @return session {@link GameState}
     */
    public GameState getState() {
        return state;
    }

    /**
     * Returns the event publisher dispatching domain events for this session.
     *
     * @return session {@link GameEventPublisher}
     */
    public GameEventPublisher getPublisher() {
        return publisher;
    }

    /**
     * Returns the HUD projector tracking display state for this session.
     *
     * @return session {@link HudProjector}
     */
    public HudProjector getHudProjector() {
        return hudProjector;
    }
}