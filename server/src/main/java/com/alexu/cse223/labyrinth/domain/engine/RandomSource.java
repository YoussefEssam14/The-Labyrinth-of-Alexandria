package com.alexu.cse223.labyrinth.domain.engine;

/**
 * Abstraction over pseudorandom number generation used by the game engine, spawners, and
 * movement strategies to support deterministic replay.
 */
public interface RandomSource {

    /**
     * Returns a pseudorandom {@code double} value uniformly distributed in {@code [0.0, 1.0)}.
     *
     * @return pseudorandom value greater than or equal to {@code 0.0} and less than {@code 1.0}
     */
    double nextDouble();

    /**
     * Returns a pseudorandom {@code int} value uniformly distributed in {@code [0, bound)}.
     *
     * @param bound upper bound (exclusive); must be positive
     * @return pseudorandom integer greater than or equal to {@code 0} and less than {@code bound}
     * @throws IllegalArgumentException if {@code bound <= 0}
     */
    int nextInt(int bound);
}