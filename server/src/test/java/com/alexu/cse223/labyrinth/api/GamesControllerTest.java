package com.alexu.cse223.labyrinth.api;

import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.alexu.cse223.labyrinth.config.WebConfig;
import com.alexu.cse223.labyrinth.domain.creation.GameConfig;
import com.alexu.cse223.labyrinth.domain.creation.GameSessionBuilder;
import com.alexu.cse223.labyrinth.domain.creation.MazeBuilder;
import com.alexu.cse223.labyrinth.domain.engine.GameSession;
import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Enemy;
import com.alexu.cse223.labyrinth.domain.model.Gem;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.repository.GameRegistry;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@WebMvcTest(GamesController.class)
@Import({WebConfig.class, GlobalExceptionHandler.class})
class GamesControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private WebConfig webConfig;

    private final List<String> createdGameIds = new ArrayList<>();

    @BeforeEach
    void ensureBuiltInMazesRegistered() throws IOException {
        webConfig.gameRegistry();
    }

    @AfterEach
    void cleanUpSessions() {
        GameRegistry registry = GameRegistry.getInstance();
        for (String id : createdGameIds) {
            registry.delete(id);
        }
        createdGameIds.clear();
    }

    @Test
    void startGameCreatesSessionWithExplicitAndDefaultOptions() throws Exception {
        String id1 = startTrackedGame("{\"mazeId\":1,\"level\":\"EASY\",\"seed\":42}");

        mockMvc.perform(get("/api/games/" + id1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.gameId").value(id1))
                .andExpect(jsonPath("$.levelId").value("EASY"))
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.hero.position.x").value(1))
                .andExpect(jsonPath("$.hero.position.y").value(1))
                .andExpect(jsonPath("$.enemies.length()").value(2))
                .andExpect(jsonPath("$.hud.lives").value(3))
                .andExpect(jsonPath("$.score").isEmpty());

        // Nullable seed should also succeed.
        startTrackedGame("{\"mazeId\":2,\"level\":\"MEDIUM\",\"seed\":null}");
    }

    @Test
    void startGameHandlesMissingMazeInvalidLevelAndMalformedJson() throws Exception {
        mockMvc.perform(post("/api/games")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mazeId\":999,\"level\":\"EASY\",\"seed\":1}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));

        mockMvc.perform(post("/api/games")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mazeId\":1,\"level\":\"IMPOSSIBLE\",\"seed\":1}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        mockMvc.perform(post("/api/games")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{bad-json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void getGameAndHudReturnStateAnd404WhenMissing() throws Exception {
        String id = startTrackedGame("{\"mazeId\":1,\"level\":\"EASY\",\"seed\":7}");

        mockMvc.perform(get("/api/games/" + id + "/hud"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lives").value(3))
                .andExpect(jsonPath("$.turn").value(0))
                .andExpect(jsonPath("$.gemsCollected").value(0))
                .andExpect(jsonPath("$.levelId").value("EASY"));

        mockMvc.perform(get("/api/games/nonexistent"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));

        mockMvc.perform(get("/api/games/nonexistent/hud"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void moveHandlesValidMoveWall400AndMissing404() throws Exception {
        String id = startTrackedGame("{\"mazeId\":1,\"level\":\"EASY\",\"seed\":9}");

        mockMvc.perform(post("/api/games/" + id + "/moves")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"direction\":\"RIGHT\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.state.gameId").value(id))
                .andExpect(jsonPath("$.state.hud.turn").value(1))
                .andExpect(jsonPath("$.events[*].type", hasItem("HERO_MOVED")));

        mockMvc.perform(post("/api/games/" + id + "/moves")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"direction\":\"UP\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        mockMvc.perform(post("/api/games/" + id + "/moves")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("direction must not be null"));

        mockMvc.perform(post("/api/games/" + id + "/moves")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"direction\":null}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("direction must not be null"));

        mockMvc.perform(post("/api/games/nonexistent/moves")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"direction\":\"RIGHT\"}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void moveConvertsAllDomainEventsAndReturns409AfterGameEnds() throws Exception {
        GameSession session = createDeterministicEventSession();
        String id = session.getId();
        createdGameIds.add(id);
        GameRegistry.getInstance().save(session);

        // 1. RIGHT onto (2,1): collects gem -> HERO_MOVED + GEM_COLLECTED
        mockMvc.perform(post("/api/games/" + id + "/moves")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"direction\":\"RIGHT\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.events[*].type", hasItem("HERO_MOVED")))
                .andExpect(jsonPath("$.events[*].type", hasItem("GEM_COLLECTED")))
                .andExpect(jsonPath("$.state.hud.gemsCollected").value(1))
                .andExpect(jsonPath("$.state.hud.lives").value(4));

        // 2. RIGHT onto (3,1) LOOPHOLE -> teleports to (5,1): TELEPORTED_THROUGH_LOOPHOLE
        mockMvc.perform(post("/api/games/" + id + "/moves")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"direction\":\"RIGHT\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.events[*].type", hasItem("TELEPORTED_THROUGH_LOOPHOLE")))
                .andExpect(jsonPath("$.state.hero.position.x").value(5))
                .andExpect(jsonPath("$.state.hero.position.y").value(1));

        // 3. DOWN onto (5,2) WELL -> LIFE_LOST, respawns at entrance (1,1)
        mockMvc.perform(post("/api/games/" + id + "/moves")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"direction\":\"DOWN\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.events[*].type", hasItem("LIFE_LOST")))
                .andExpect(jsonPath("$.state.hero.position.x").value(1))
                .andExpect(jsonPath("$.state.hero.position.y").value(1));

        // 4. DOWN onto (1,2) EXIT -> GAME_ENDED + numeric Score.elapsed timestamp
        mockMvc.perform(post("/api/games/" + id + "/moves")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"direction\":\"DOWN\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.events[*].type", hasItem("GAME_ENDED")))
                .andExpect(jsonPath("$.state.status").value("WON"))
                .andExpect(jsonPath("$.state.score.elapsed").isNumber());

        // 5. Further move on finished game -> 409 Conflict
        mockMvc.perform(post("/api/games/" + id + "/moves")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"direction\":\"RIGHT\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void restartAndDeleteManageSessionLifecycle() throws Exception {
        String originalId = startTrackedGame("{\"mazeId\":1,\"level\":\"HARD\",\"seed\":5}");

        MvcResult restartResult = mockMvc.perform(post("/api/games/" + originalId + "/restart"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.levelId").value("HARD"))
                .andExpect(jsonPath("$.hud.turn").value(0))
                .andReturn();

        JsonNode restartedJson = objectMapper.readTree(restartResult.getResponse().getContentAsString());
        String newId = restartedJson.get("gameId").asText();
        createdGameIds.add(newId);

        mockMvc.perform(get("/api/games/" + originalId))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/games/" + newId))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/games/" + newId))
                .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/games/nonexistent/restart"))
                .andExpect(status().isNotFound());
    }

    private String startTrackedGame(String bodyJson) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/games")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bodyJson))
                .andExpect(status().isCreated())
                .andReturn();
        String gameId = objectMapper.readTree(result.getResponse().getContentAsString()).get("gameId").asText();
        createdGameIds.add(gameId);
        return gameId;
    }

    private static GameSession createDeterministicEventSession() {
        MazeBuilder builder = new MazeBuilder().size(8, 8);
        for (int i = 0; i < 8; i++) {
            builder.tile(new Position(i, 0), CellType.WALL);
            builder.tile(new Position(i, 7), CellType.WALL);
            builder.tile(new Position(0, i), CellType.WALL);
            builder.tile(new Position(7, i), CellType.WALL);
        }
        Maze maze = builder
                .tile(new Position(1, 1), CellType.ENTRANCE)
                .tile(new Position(1, 2), CellType.EXIT)
                .tile(new Position(3, 1), CellType.LOOPHOLE)
                .tile(new Position(5, 1), CellType.LOOPHOLE)
                .pairLoopholes(new Position(3, 1), new Position(5, 1))
                .tile(new Position(5, 2), CellType.WELL)
                .build();

        GameConfig config = new GameConfig(1, "EASY", 101L, 0.0, 3, 2);

        GameSession session = new GameSessionBuilder()
                .config(config)
                .maze(maze)
                .strategy((enemy, state, random) -> enemy.getPosition())
                .build();

        List<Enemy> enemies = session.getState().getEnemies();
        enemies.get(0).moveTo(new Position(6, 5));
        enemies.get(1).moveTo(new Position(6, 6));
        session.getState().getGems().add(new Gem(1, new Position(2, 1)));
        return session;
    }
}
