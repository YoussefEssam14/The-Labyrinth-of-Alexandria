# Backend Structure (`server/`)

Matches Section 3 of `2026-27 Project-Labyrinth-of-Alexandria.pdf`, `docs/uml/package-diagram.drawio`, and `docs/uml/class-diagram.drawio`.

```text
server/
├── pom.xml                          # [DONE] Java 17+, Spring Boot Web, JUnit 5, Mockito, JaCoCo, Javadoc plugin
├── src/
│   ├── main/
│   │   ├── java/com/alexu/cse223/labyrinth/
│   │   │   ├── LabyrinthApplication.java        # [DONE] @SpringBootApplication entry point
│   │   │   │
│   │   │   ├── api/                             # Presentation layer (REST + DTOs)
│   │   │   │   ├── GamesController.java         # POST /api/games, GET/DELETE /api/games/{id}, .../moves, .../hud, .../restart
│   │   │   │   ├── MazesController.java         # GET /api/mazes
│   │   │   │   ├── GlobalExceptionHandler.java  # @RestControllerAdvice -> 400, 404, 409 JSON ErrorDto
│   │   │   │   └── dto/                         # StartGameRequest, MoveRequest, GameStateDto, HudDto, HeroDto, EnemyDto, GemDto, MazeDto, EventDto, ErrorDto
│   │   │   │
│   │   │   ├── facade/                          # Single entry point for controllers
│   │   │   │   ├── GameFacade.java
│   │   │   │   ├── GameSnapshot.java            # [DONE]
│   │   │   │   └── TurnOutcome.java             # [DONE]
│   │   │   │
│   │   │   ├── domain/                          # Pure Java (NO org.springframework.web imports!)
│   │   │   │   ├── model/                       # [DONE] All 11 files implemented + Javadoc
│   │   │   │   │   ├── Maze.java, Cell.java, CellType.java, Direction.java, Position.java
│   │   │   │   │   ├── Hero.java, Enemy.java, Gem.java
│   │   │   │   │   └── GameState.java, GameStatus.java, Score.java
│   │   │   │   ├── creation/
│   │   │   │   │   ├── MazeBuilder.java, MazeValidator.java
│   │   │   │   │   ├── GameConfig.java [DONE], GameSessionBuilder.java
│   │   │   │   │   └── CellContentFactory.java, DefaultCellContentFactory.java, SafeZoneCellContentFactory.java
│   │   │   │   ├── strategy/
│   │   │   │   │   ├── EnemyMovementStrategy.java, LevelRegistry.java
│   │   │   │   │   └── RandomWalkStrategy.java, GreedyChaseStrategy.java, ShortestPathChaseStrategy.java
│   │   │   │   ├── events/
│   │   │   │   │   ├── GameEvent.java, GameObserver.java, GameEventPublisher.java, LifeLossCause.java [DONE]
│   │   │   │   │   ├── HeroMovedEvent.java, LifeLostEvent.java, GemCollectedEvent.java
│   │   │   │   │   ├── TeleportedThroughLoopholeEvent.java, GameEndedEvent.java
│   │   │   │   │   └── HudProjector.java, HudSnapshot.java [DONE], GameEventLog.java
│   │   │   │   └── engine/
│   │   │   │       ├── GameEngine.java, GameSession.java, GemSpawner.java
│   │   │   │       └── RandomSource.java, SeededRandomSource.java
│   │   │   │
│   │   │   ├── adapter/                         # External maze formats -> MazeSource
│   │   │   │   ├── MazeSource.java
│   │   │   │   ├── JsonMazeAdapter.java
│   │   │   │   └── LegacyTextMazeAdapter.java
│   │   │   │
│   │   │   ├── repository/                      # In-memory storage
│   │   │   │   ├── GameRepository.java
│   │   │   │   └── GameRegistry.java            # Hand-written thread-safe Singleton
│   │   │   │
│   │   │   └── config/                          # Spring wiring & CORS
│   │   │       └── WebConfig.java               # CORS for Angular + @Bean wiring (wraps GameRegistry.getInstance(), loads mazes, registers strategies)
│   │   │
│   │   └── resources/
│   │   │   ├── application.properties           # [DONE] Server port (8080)
│   │       └── mazes/                           # At least 2 built-in maze files (.json / .txt)
│   │
│   └── test/java/com/alexu/cse223/labyrinth/    # JUnit 5 + Mockito + @WebMvcTest (target >= 80% JaCoCo coverage)
│       ├── domain/                              # Pure unit tests (no Spring context needed)
│       ├── facade/
│       ├── adapter/
│       └── api/                                 # MockMvc controller & error status tests (400, 404, 409)
```

## Rules from the Spec

1. **`domain/` stays 100% framework-free** — no `org.springframework.web` imports, and no `Math.random()` (always inject `RandomSource`).
2. **Controllers only talk to `GameFacade`** — never reach directly into `GameEngine`, `GameRegistry`, or repositories.
3. **Javadoc & Coverage** — every public method needs Javadoc (`mvn javadoc:javadoc`), and server-side line coverage must be ≥ 80% (`mvn test jacoco:report`).
