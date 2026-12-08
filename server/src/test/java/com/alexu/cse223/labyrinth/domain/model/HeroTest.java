package com.alexu.cse223.labyrinth.domain.model;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class HeroTest {

    @Test
    void constructorInitializesAtEntranceWithThreeLivesAndZeroGems() {
        Position entrance = new Position(1, 1);
        Hero hero = new Hero(entrance);

        assertEquals(entrance, hero.getPosition());
        assertEquals(3, hero.getLives());
        assertEquals(0, hero.getGemsCollected());
        assertFalse(hero.isArrivedByLoophole());
    }

    @Test
    void moveToUpdatesHeroPosition() {
        Hero hero = new Hero(new Position(0, 0));
        Position dest = new Position(3, 5);

        hero.moveTo(dest);

        assertEquals(dest, hero.getPosition());
    }

    @Test
    void collectGemGrantsLifeUpToFiveCapWhileStillCountingGems() {
        Hero hero = new Hero(new Position(0, 0));

        hero.collectGem(); // 4 lives, 1 gem
        hero.collectGem(); // 5 lives, 2 gems
        hero.collectGem(); // capped at 5 lives, 3 gems

        assertEquals(Hero.MAX_LIVES, hero.getLives());
        assertEquals(3, hero.getGemsCollected());
    }

    @Test
    void loseLifeDecrementsRespawnsAtEntranceClearsLoopholeFlagAndClampsAtZero() {
        Position entrance = new Position(1, 1);
        Hero hero = new Hero(entrance);
        hero.moveTo(new Position(4, 4));
        hero.setArrivedByLoophole(true);
        assertTrue(hero.isArrivedByLoophole());

        hero.loseLife(entrance);
        assertEquals(2, hero.getLives());
        assertEquals(entrance, hero.getPosition());
        assertFalse(hero.isArrivedByLoophole());

        hero.loseLife(entrance); // 1
        hero.loseLife(entrance); // 0
        hero.loseLife(entrance); // stays 0
        assertEquals(0, hero.getLives());
    }
}
