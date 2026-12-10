package com.alexu.cse223.labyrinth.api;

import java.util.List;
import java.util.Map;
import java.util.Random;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.alexu.cse223.labyrinth.api.dto.EnemyDto;
import com.alexu.cse223.labyrinth.api.dto.EventDto;
import com.alexu.cse223.labyrinth.api.dto.GameStateDto;
import com.alexu.cse223.labyrinth.api.dto.GemDto;
import com.alexu.cse223.labyrinth.api.dto.HeroDto;
import com.alexu.cse223.labyrinth.api.dto.HudDto;
import com.alexu.cse223.labyrinth.api.dto.MoveRequestDto;
import com.alexu.cse223.labyrinth.api.dto.MoveResponseDto;
import com.alexu.cse223.labyrinth.api.dto.StartGameRequestDto;
import com.alexu.cse223.labyrinth.domain.creation.GameConfig;
import com.alexu.cse223.labyrinth.domain.events.GameEndedEvent;
import com.alexu.cse223.labyrinth.domain.events.GameEvent;
import com.alexu.cse223.labyrinth.domain.events.GemCollectedEvent;
import com.alexu.cse223.labyrinth.domain.events.HeroMovedEvent;
import com.alexu.cse223.labyrinth.domain.events.HudSnapshot;
import com.alexu.cse223.labyrinth.domain.events.LifeLostEvent;
import com.alexu.cse223.labyrinth.domain.events.TeleportedThroughLoopholeEvent;
import com.alexu.cse223.labyrinth.facade.GameFacade;
import com.alexu.cse223.labyrinth.facade.GameSnapshot;
import com.alexu.cse223.labyrinth.facade.TurnOutcome;

@RestController 
@RequestMapping("/api/games")
public class GamesController {
    private final GameFacade service;

    public GamesController(GameFacade service) {
        this.service = service;
    }

    @PostMapping
    public GameStateDto startGame(@RequestBody StartGameRequestDto requestDto) {
        GameConfig config = new GameConfig();
        if (requestDto.playerName() != null){
            config.setPlayerName(requestDto.playerName());
        }
        config.setMazeId(requestDto.mazeId());
        config.setLevelId(requestDto.level());
        if (requestDto.seed() == null) {
            config.setSeed(new Random().nextLong());
        }else {
            config.setSeed(requestDto.seed());
        }
        return convertToDto(service.startGame(config));
        
    }

    @GetMapping("/{id}")
    public GameStateDto getGame(@PathVariable String id) {
        return convertToDto(service.getGame(id));
    }

    @PostMapping("/{id}/moves")
    public MoveResponseDto move(@PathVariable String id, @RequestBody MoveRequestDto requestDto) {
        TurnOutcome result = service.move(id, requestDto.direction());
        return new MoveResponseDto(convertToDto(result.getSnapshot()), convertToDto(result.getEvents()));
    }

    @GetMapping("/{id}/hud")
    public HudDto getHud(@PathVariable String id) {
        HudSnapshot hud = service.getHud(id);
        return new HudDto(hud.getLives(), hud.getPosition(), hud.getTurn(), hud.getGemsCollected(), hud.getLevelId(), hud.getExitBearingDegrees());
    }

    @PostMapping("/{id}/restart")
    public GameStateDto restart(@PathVariable String id) {
        return convertToDto(service.restart(id));
    }

    @DeleteMapping("/{id}")
    public void deleteGame(@PathVariable String id) {
        service.deleteGame(id);
    }

    private GameStateDto convertToDto(GameSnapshot snapshot) {
        HeroDto hero = new HeroDto(snapshot.getHeroPosition());
        List<EnemyDto> enemies = snapshot.getEnemies().stream().map(e -> new EnemyDto(e.getId(), e.getPosition())).toList();
        List<GemDto> gems = snapshot.getGems().stream().map(g -> new GemDto(g.getId(), g.getPosition())).toList();
        return new GameStateDto(snapshot.getGameId(), snapshot.getLevelId(), snapshot.getStatus(), hero, enemies, gems, getHud(snapshot.getGameId()), snapshot.getScore());
    }

    private List<EventDto> convertToDto(List<GameEvent> events) {
        return events.stream().map(this::convertToDto).toList();
    }

    private EventDto convertToDto(GameEvent event) {
        if (event instanceof HeroMovedEvent e) {
            return new EventDto(
                    "HERO_MOVED", e.gameId(), e.turn(),
                    Map.of("from", e.from(), "to", e.to()));
        }
        if (event instanceof TeleportedThroughLoopholeEvent e) {
            return new EventDto(
                    "TELEPORTED_THROUGH_LOOPHOLE", e.gameId(), e.turn(),
                    Map.of("from", e.from(), "to", e.to()));
        }
        if (event instanceof GemCollectedEvent e) {
            return new EventDto(
                    "GEM_COLLECTED", e.gameId(), e.turn(),
                    Map.of("position", e.position(), "livesAfter", e.livesAfter()));
        }
        if (event instanceof LifeLostEvent e) {
            return new EventDto(
                    "LIFE_LOST", e.gameId(), e.turn(),
                    Map.of("cause", e.cause().name(), "livesRemaining", e.livesRemaining()));
        }
        if (event instanceof GameEndedEvent e) {
            return new EventDto(
                    "GAME_ENDED", e.gameId(), e.turn(),
                    Map.of("status", e.status(), "score", e.score()));
        }
        throw new IllegalArgumentException("Unsupported event type: " + event.getClass().getName());
    } 
}
