package com.alexu.cse223.labyrinth.api.dto;

import java.util.List;

import com.alexu.cse223.labyrinth.domain.model.GameStatus;
import com.alexu.cse223.labyrinth.domain.model.Score;

public class GameStateDto {
    private String gameId;
    private String levelId;
    private GameStatus status;
    private HeroDto hero;
    private List<EnemyDto> enemies;
    private List<GemDto> gems;
    private HudDto hud;
    private List<EventDto> events;
    private Score score;

    public GameStateDto() {}

    public GameStateDto(String gameId, String levelId, GameStatus status, HeroDto hero, List<EnemyDto> enemies,
            List<GemDto> gems, HudDto hud, List<EventDto> events, Score score) {
        this.gameId = gameId;
        this.levelId = levelId;
        this.status = status;
        this.hero = hero;
        this.enemies = enemies;
        this.gems = gems;
        this.hud = hud;
        this.events = events;
        this.score = score;
    }

    public String getGameId() {
        return gameId;
    }

    public void setGameId(String gameId) {
        this.gameId = gameId;
    }

    public String getLevelId() {
        return levelId;
    }

    public void setLevelId(String levelId) {
        this.levelId = levelId;
    }

    public GameStatus getStatus() {
        return status;
    }

    public void setStatus(GameStatus status) {
        this.status = status;
    }

    public HeroDto getHero() {
        return hero;
    }

    public void setHero(HeroDto hero) {
        this.hero = hero;
    }

    public List<EnemyDto> getEnemies() {
        return enemies;
    }

    public void setEnemies(List<EnemyDto> enemies) {
        this.enemies = enemies;
    }

    public List<GemDto> getGems() {
        return gems;
    }

    public void setGems(List<GemDto> gems) {
        this.gems = gems;
    }

    public HudDto getHud() {
        return hud;
    }

    public void setHud(HudDto hud) {
        this.hud = hud;
    }

    public List<EventDto> getEvents() {
        return events;
    }

    public void setEvents(List<EventDto> events) {
        this.events = events;
    }

    public Score getScore() {
        return score;
    }

    public void setScore(Score score) {
        this.score = score;
    }
}
