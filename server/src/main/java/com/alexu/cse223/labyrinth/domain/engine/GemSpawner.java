package com.alexu.cse223.labyrinth.domain.engine;

import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;

import com.alexu.cse223.labyrinth.domain.creation.CellContentFactory;
import com.alexu.cse223.labyrinth.domain.model.Enemy;
import com.alexu.cse223.labyrinth.domain.model.GameState;
import com.alexu.cse223.labyrinth.domain.model.Gem;
import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * Probabilistically spawns new {@link Gem} instances onto unoccupied floor cells
 * during active gameplay up to a configured maximum count.
 */
public class GemSpawner {
    private final double probability;
    private final int maxGems;
    private final CellContentFactory factory;

    /**
     * Constructs a gem spawner with the given per-turn spawn probability, active cap,
     * and content factory.
     *
     * @param probability spawn chance per turn in {@code [0.0, 1.0]}
     * @param maxGems     maximum number of active gems allowed on the board at once ({@code >= 0})
     * @param factory     non-null {@link CellContentFactory} used to instantiate new gems
     * @throws IllegalArgumentException if {@code probability} is outside {@code [0.0, 1.0]}
     *                                  or {@code maxGems < 0}
     * @throws NullPointerException     if {@code factory} is {@code null}
     */
    public GemSpawner(double probability, int maxGems, CellContentFactory factory) {
        if (Double.isNaN(probability) || probability < 0.0 || probability > 1.0) {
            throw new IllegalArgumentException("Spawn probability must be in [0.0, 1.0]: " + probability);
        }
        if (maxGems < 0) {
            throw new IllegalArgumentException("maxGems must be non-negative: " + maxGems);
        }
        this.probability = probability;
        this.maxGems = maxGems;
        this.factory = Objects.requireNonNull(factory, "factory must not be null");
    }

    /**
     * Attempts to spawn a single {@link Gem} on a randomly chosen unoccupied floor cell
     * and appends it to {@code state}'s active gem list.
     *
     * <p>No gem is spawned if the active gem count has reached {@code maxGems}, the random
     * roll does not pass {@code probability}, or no free floor cells remain.
     *
     * @param state  non-null current {@link GameState}
     * @param random non-null {@link RandomSource} controlling spawn roll and cell selection
     * @return an {@link Optional} containing the newly spawned {@link Gem}, or
     *         {@link Optional#empty()} if no gem was spawned
     * @throws NullPointerException if {@code state} or {@code random} is {@code null}
     */
    public Optional<Gem> maybeSpawn(GameState state, RandomSource random) {
        Objects.requireNonNull(state, "state must not be null");
        Objects.requireNonNull(random, "random must not be null");

        if (state.getGems().size() >= maxGems || random.nextDouble() >= probability) {
            return Optional.empty();
        }

        Set<Position> taken = new HashSet<>();
        for (Gem gem : state.getGems()) {
            taken.add(gem.getPosition());
        }
        for (Enemy enemy : state.getEnemies()) {
            taken.add(enemy.getPosition());
        }
        taken.add(state.getHero().getPosition());

        List<Position> freePositions = state.getMaze().freeFloor(taken);
        if (freePositions.isEmpty()) {
            return Optional.empty();
        }

        Position randomPosition = freePositions.get(random.nextInt(freePositions.size()));
        Gem spawnedGem = factory.createGem(randomPosition);
        state.getGems().add(spawnedGem);
        return Optional.of(spawnedGem);
    }
}