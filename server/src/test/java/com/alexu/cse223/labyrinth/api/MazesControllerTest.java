package com.alexu.cse223.labyrinth.api;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.IOException;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import com.alexu.cse223.labyrinth.config.WebConfig;

@WebMvcTest(MazesController.class)
@Import({WebConfig.class, GlobalExceptionHandler.class})
class MazesControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private WebConfig webConfig;

    @BeforeEach
    void ensureBuiltInMazesRegistered() throws IOException {
        // Other unit tests clear GameRegistry.getInstance(); re-register built-in mazes cleanly.
        webConfig.gameRegistry();
    }

    @Test
    void listMazesReturnsBuiltInSummaries() throws Exception {
        mockMvc.perform(get("/api/mazes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id", hasItem(1)))
                .andExpect(jsonPath("$[*].id", hasItem(2)))
                .andExpect(jsonPath("$[*].id", hasItem(3)))
                .andExpect(jsonPath("$[*].id", hasItem(4)))
                .andExpect(jsonPath("$[?(@.id==1)].name", containsInAnyOrder("Pharonic Clockwork Foundry")))
                .andExpect(jsonPath("$[?(@.id==1)].width", containsInAnyOrder(14)))
                .andExpect(jsonPath("$[?(@.id==2)].name", containsInAnyOrder("Library Of Alexandria")))
                .andExpect(jsonPath("$[?(@.id==2)].width", containsInAnyOrder(14)))
                .andExpect(jsonPath("$[?(@.id==3)].name", containsInAnyOrder("Wwi Trenches")))
                .andExpect(jsonPath("$[?(@.id==4)].name", containsInAnyOrder("Greek Acropolis")));
    }

    @Test
    void getMazeReturnsFullLayout() throws Exception {
        mockMvc.perform(get("/api/mazes/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.width").value(14))
                .andExpect(jsonPath("$.height").value(12))
                .andExpect(jsonPath("$.cells").isArray())
                .andExpect(jsonPath("$.entrance.x").value(1))
                .andExpect(jsonPath("$.entrance.y").value(1))
                .andExpect(jsonPath("$.exits[0].x").value(12))
                .andExpect(jsonPath("$.exits[0].y").value(10));

        mockMvc.perform(get("/api/mazes/2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.width").value(14))
                .andExpect(jsonPath("$.height").value(12))
                .andExpect(jsonPath("$.entrance.x").value(1))
                .andExpect(jsonPath("$.entrance.y").value(1));
    }

    @Test
    void getMazeRejectsMissingIdWith404AndNonNumericIdWith400() throws Exception {
        mockMvc.perform(get("/api/mazes/999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Not Found"));

        mockMvc.perform(get("/api/mazes/not-a-number"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Bad Request"));
    }

    @Test
    void listLevelsReturnsDefaultLevelsInOrder() throws Exception {
        mockMvc.perform(get("/api/levels"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0]").value("EASY"))
                .andExpect(jsonPath("$[1]").value("MEDIUM"))
                .andExpect(jsonPath("$[2]").value("HARD"));
    }
}
