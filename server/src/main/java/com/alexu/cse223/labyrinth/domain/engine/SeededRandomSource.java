package com.alexu.cse223.labyrinth.domain.engine;

import java.util.Random;

/**
 * Deterministic {@link RandomSource} implementation backed by a seeded {@link Random}
 * generator.
 */
public class SeededRandomSource implements RandomSource {
    private final Random random;

    /**
     * Creates a deterministic random source backed by {@link Random} initialized with {@code seed}.
     * Two instances constructed with the same seed produce identical sequences of values.
     *
     * @param seed initial seed value for the underlying generator
     */
    public SeededRandomSource(long seed) {
        this.random = new Random(seed);
    }

    /**
     * {@inheritDoc}
     */
    @Override
    public double nextDouble() {
        return random.nextDouble();
    }

    /**
     * {@inheritDoc}
     */
    @Override
    public int nextInt(int bound) {
        return random.nextInt(bound);
    }
}