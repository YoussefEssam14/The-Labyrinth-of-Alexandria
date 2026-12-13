package com.alexu.cse223.labyrinth.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.IOException;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.test.web.servlet.MockMvc;

import com.alexu.cse223.labyrinth.LabyrinthApplication;
import com.alexu.cse223.labyrinth.domain.strategy.LevelRegistry;
import com.alexu.cse223.labyrinth.facade.GameFacade;
import com.alexu.cse223.labyrinth.repository.GameRegistry;

@SpringBootTest
@AutoConfigureMockMvc
class WebConfigTest {

    @Autowired
    private ApplicationContext context;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private WebConfig webConfig;

    @Autowired
    private GameRegistry gameRegistry;

    @Autowired
    private LevelRegistry levelRegistry;

    @Autowired
    private GameFacade gameFacade;

    @BeforeEach
    void ensureBuiltInMazesRegistered() throws IOException {
        webConfig.gameRegistry();
    }

    @Test
    void applicationContextWiresBeansAndLoadsClasspathMazes() {
        assertNotNull(context.getBean(LabyrinthApplication.class));
        assertSame(GameRegistry.getInstance(), gameRegistry);
        assertNotNull(levelRegistry);
        assertNotNull(gameFacade);

        assertTrue(gameRegistry.maze(1).isPresent());
        assertTrue(gameRegistry.maze(2).isPresent());
        assertTrue(gameRegistry.maze(3).isPresent());
        assertTrue(gameRegistry.maze(4).isPresent());
        assertEquals("Pharonic Clockwork Foundry", gameRegistry.maze(1).get().metadata().getName());
        assertEquals("Library Of Alexandria", gameRegistry.maze(2).get().metadata().getName());
        assertEquals("Wwi Trenches", gameRegistry.maze(3).get().metadata().getName());
        assertEquals("Greek Acropolis", gameRegistry.maze(4).get().metadata().getName());
        assertEquals(List.of("EASY", "MEDIUM", "HARD"), levelRegistry.registeredLevels());
    }

    @Test
    void corsAllowsAngularDevOriginAndRejectsUnknownOrigin() throws Exception {
        mockMvc.perform(options("/api/mazes")
                        .header("Origin", "http://localhost:4200")
                        .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:4200"));

        mockMvc.perform(options("/api/mazes")
                        .header("Origin", "http://evil.example")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isForbidden());
    }
}
