# The Labyrinth of Alexandria

Turn-based maze-escape game built with **Spring Boot** (`/server`) and **Angular** (`/client`).

## Requirements

- **Java JDK 17+**
- **Apache Maven 3.9+**
- **Node.js 20+** and **npm**
- **Angular CLI** (`npm install -g @angular/cli`)

## How to Run

### Using the `Makefile` (Recommended)

Run commands from the project root on Windows, macOS, or Linux (with `make` installed):

1. **Install front-end packages** (first time only):
   ```bash
   make install
   ```
2. **Start both back end and front end together** (`http://localhost:8080` & `http://localhost:4200`):
   ```bash
   make run
   ```

Other available `make` targets (run `make help` to list them):
- `make backend` — start only the Spring Boot back end
- `make frontend` — start only the Angular front end
- `make test` — run both back-end (`make test-backend`) and front-end (`make test-frontend`) tests
- `make build` — package the back end and build the front end

### Manual Commands

1. **Start the back end** (`http://localhost:8080`):
   ```bash
   cd server && mvn spring-boot:run
   ```
2. **Install front-end packages** (first time only):
   ```bash
   cd client && npm install
   ```
3. **Start the front end** (`http://localhost:4200`):
   ```bash
   cd client && ng serve --open
   ```

## REST API Documentation

Base URL: `http://localhost:8080/api`  
Content-Type: `application/json`

### Endpoints Overview

| Method | Path | Success Status | Description |
|--------|------|----------------|-------------|
| `GET` | `/api/mazes` | `200 OK` | List metadata summaries for all registered mazes |
| `GET` | `/api/mazes/{id}` | `200 OK` | Retrieve the full tile grid, entrance, and exits for a maze |
| `GET` | `/api/levels` | `200 OK` | List available difficulty level IDs |
| `POST` | `/api/games` | `201 Created` | Create a new game session |
| `GET` | `/api/games/{id}` | `200 OK` | Retrieve the current state snapshot of a game session |
| `POST` | `/api/games/{id}/moves` | `200 OK` | Execute one hero movement turn |
| `GET` | `/api/games/{id}/hud` | `200 OK` | Retrieve the current HUD projection for a session |
| `POST` | `/api/games/{id}/restart` | `200 OK` | Start a new session with the same config and remove the old one |
| `DELETE` | `/api/games/{id}` | `204 No Content` | Delete a game session if present (idempotent) |

### Mazes & Levels

#### `GET /api/mazes`
Returns `200 OK` with an array of `MazeSummaryDto`:
```json
[
  { "id": 1, "name": "Pharaonic Clockwork Foundry", "width": 15, "height": 15 }
]
```

#### `GET /api/mazes/{id}`
Returns `200 OK` with `MazeDto`:
```json
{
  "width": 15,
  "height": 15,
  "cells": [["WALL", "FLOOR", "ENTRANCE"]],
  "entrance": { "x": 1, "y": 1 },
  "exits": [{ "x": 13, "y": 13 }]
}
```
Errors: `400 Bad Request` (non-integer `id`), `404 Not Found` (unknown maze ID).

#### `GET /api/levels`
Returns `200 OK` with available difficulty level identifiers in progression order:
```json
["EASY", "MEDIUM", "HARD"]
```

### Game Sessions

#### `POST /api/games`
Creates and starts a new game session.

Request body (`StartGameRequestDto`):
```json
{
  "mazeId": 1,
  "level": "EASY",
  "seed": 42
}
```
- `seed` is optional (`null` or omitted uses a random seed).

Returns `201 Created` with `GameStateDto`:
```json
{
  "gameId": "550e8400-e29b-41d4-a716-446655440000",
  "levelId": "EASY",
  "status": "IN_PROGRESS",
  "hero": { "position": { "x": 1, "y": 1 } },
  "enemies": [
    { "id": 1, "position": { "x": 8, "y": 5 } },
    { "id": 2, "position": { "x": 10, "y": 9 } }
  ],
  "gems": [],
  "hud": {
    "lives": 3,
    "position": { "x": 1, "y": 1 },
    "turn": 0,
    "gemsCollected": 0,
    "levelId": "EASY",
    "exitBearingDegrees": 135.0
  },
  "score": null
}
```
Errors: `400 Bad Request` (malformed JSON, blank/null/unknown `level`), `404 Not Found` (unknown `mazeId`).

#### `GET /api/games/{id}`
Returns `200 OK` with `GameStateDto`.  
Errors: `404 Not Found` (unknown session ID).

#### `POST /api/games/{id}/moves`
Executes one hero turn and resolves tile effects, enemy movement, collisions, and gem spawning.

Request body (`MoveRequestDto`):
```json
{
  "direction": "RIGHT"
}
```
Valid directions: `UP`, `DOWN`, `LEFT`, `RIGHT`.

Returns `200 OK` with `MoveResponseDto`:
```json
{
  "state": { "...": "updated GameStateDto" },
  "events": [
    {
      "type": "HERO_MOVED",
      "gameId": "550e8400-e29b-41d4-a716-446655440000",
      "turn": 1,
      "data": {
        "from": { "x": 1, "y": 1 },
        "to": { "x": 2, "y": 1 }
      }
    }
  ]
}
```
Errors:
- `400 Bad Request` — missing/null `direction`, malformed JSON, or move is out of bounds / into a `WALL` (does not advance the turn).
- `404 Not Found` — unknown session ID.
- `409 Conflict` — game session is already finished (`WON` or `LOST`).

#### `GET /api/games/{id}/hud`
Returns `200 OK` with `HudDto`.  
Errors: `404 Not Found` (unknown session ID).

#### `POST /api/games/{id}/restart`
Creates a fresh session using the original session's configuration (`mazeId`, `level`, `seed`, spawn parameters) and deletes the previous session.

Returns `200 OK` with the new session's initial `GameStateDto` (containing a new `gameId`).  
Errors: `404 Not Found` (unknown session ID).

#### `DELETE /api/games/{id}`
Deletes the game session from the in-memory registry if it exists.

Returns `204 No Content` with an empty body (idempotent — also returns `204` if the session ID is not found).

### Domain Event Types

Each item in `MoveResponseDto.events` has shape `{ type, gameId, turn, data }`:

| `type` | `data` fields |
|--------|---------------|
| `HERO_MOVED` | `from` (`Position`), `to` (`Position`) |
| `TELEPORTED_THROUGH_LOOPHOLE` | `from` (`Position`), `to` (`Position`) |
| `GEM_COLLECTED` | `position` (`Position`), `livesAfter` (`int`) |
| `LIFE_LOST` | `cause` (`WELL` \| `ENEMY_CONTACT`), `livesRemaining` (`int`) |
| `GAME_ENDED` | `status` (`WON` \| `LOST`), `score` (`Score`) |

### Error Response Format

All error responses use `ErrorDto`:
```json
{
  "status": 400,
  "error": "Bad Request",
  "message": "direction must not be null"
}
```

| Status | Cause |
|--------|-------|
| `400 Bad Request` | Invalid argument, missing/null `direction`, blocked move (`WALL` / out of bounds), malformed JSON, or invalid path parameter type |
| `404 Not Found` | Unknown maze ID or game session ID |
| `409 Conflict` | Attempted move on an already finished game (`WON` or `LOST`) |
| `500 Internal Server Error` | Unexpected unhandled server error |

## Assumptions

- **In-memory storage & lifecycle:** Active game sessions are stored in an in-memory registry (`GameRegistry`). There is no database persistence across server restarts and no user authentication/authorization.
- **CORS:** Cross-origin requests to `/api/**` are allowed only from `http://localhost:4200` with methods `GET`, `POST`, `DELETE`, and `OPTIONS`.
- **Single-player turn-based model:** Each session has one hero (starting at `ENTRANCE` with `3` lives) and at least `2` enemies. Each `POST /api/games/{id}/moves` executes exactly one turn.
- **Default session parameters:** When starting a game via `POST /api/games`, `GameConfig` defaults are `gemProbability = 0.15`, `maxGems = 3`, and `enemyCount = 2`.
- **Deterministic replay:** Providing the same `seed` (along with the same `mazeId` and `level`) produces deterministic enemy placement, enemy movement rolls, and gem spawning. Omitting `seed` or passing `null` generates a random seed.
- **Grid coordinates:** Maze `cells` are indexed as `cells[y][x]`, where `(0, 0)` is the top-left corner (`UP` decreases `y`, `DOWN` increases `y`, `LEFT` decreases `x`, `RIGHT` increases `x`). Valid cell types are `WALL`, `FLOOR`, `ENTRANCE`, `EXIT`, `WELL`, and paired `LOOPHOLE`.
- **Pluggable entity creation:** `CellContentFactory` is an interface so spawning/creation behavior can vary via implementations such as `DefaultCellContentFactory` (uniform floor spawn excluding entrance) and `SafeZoneCellContentFactory` (minimum Manhattan distance from entrance), configurable through `GameSessionBuilder.contentFactory(...)`.
- **Idempotent deletion & restart semantics:** `DELETE /api/games/{id}` always returns `204 No Content` even when the ID does not exist. `POST /api/games/{id}/restart` allocates a new `gameId` and deletes the old session.
- **Score timing:** `GameStateDto.score` is `null` while `status` is `IN_PROGRESS` and populated once the game transitions to `WON` or `LOST`.

## Folders

- `/server` — Spring Boot back end & JUnit tests
- `/client` — Angular front end
- `/docs` — UML diagrams, Javadoc, JaCoCo coverage report, and `report.pdf`
