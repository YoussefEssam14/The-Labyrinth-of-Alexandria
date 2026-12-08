package com.alexu.cse223.labyrinth.domain.strategy;

import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

class LevelRegistryTest {

    @Test
    void preRegistersEasyMediumAndHardCaseInsensitively() {
        LevelRegistry registry = new LevelRegistry();

        assertInstanceOf(RandomWalkStrategy.class, registry.strategyFor("EASY"));
        assertInstanceOf(RandomWalkStrategy.class, registry.strategyFor(" easy "));
        assertInstanceOf(GreedyChaseStrategy.class, registry.strategyFor("Medium"));
        assertInstanceOf(ShortestPathChaseStrategy.class, registry.strategyFor("HARD"));
        assertInstanceOf(ShortestPathChaseStrategy.class, registry.strategyFor("hard"));
    }

    @Test
    void registerAddsFourthCustomDifficultyWithoutModifyingExistingClasses() {
        LevelRegistry registry = new LevelRegistry();
        EnemyMovementStrategy stayPut = (enemy, state, random) -> enemy.getPosition();

        registry.register("NIGHTMARE", stayPut);

        assertSame(stayPut, registry.strategyFor("nightmare"));
        // Built-in strategies remain intact
        assertInstanceOf(RandomWalkStrategy.class, registry.strategyFor("EASY"));
    }

    @Test
    void rejectsNullBlankOrUnknownLevels() {
        LevelRegistry registry = new LevelRegistry();
        EnemyMovementStrategy custom = (enemy, state, random) -> enemy.getPosition();

        assertThrows(NullPointerException.class, () -> registry.register(null, custom));
        assertThrows(NullPointerException.class, () -> registry.register("CUSTOM", null));
        assertThrows(IllegalArgumentException.class, () -> registry.register("   ", custom));

        assertThrows(IllegalArgumentException.class, () -> registry.strategyFor(null));
        assertThrows(IllegalArgumentException.class, () -> registry.strategyFor("  "));
        assertThrows(IllegalArgumentException.class, () -> registry.strategyFor("IMPOSSIBLE"));
    }
}
