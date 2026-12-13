package com.alexu.cse223.labyrinth.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.NoSuchElementException;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

class GlobalExceptionHandlerTest {

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders
                .standaloneSetup(new FailingController())
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void mapsNoSuchElementWithCustomAndBlankMessageTo404() throws Exception {
        mockMvc.perform(get("/test/not-found"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Not Found"))
                .andExpect(jsonPath("$.message").value("Session missing"));

        mockMvc.perform(get("/test/not-found-blank"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Not Found"))
                .andExpect(jsonPath("$.message").value("Not Found"));
    }

    @Test
    void mapsIllegalArgumentWithCustomAndNullMessageTo400() throws Exception {
        mockMvc.perform(get("/test/bad-request"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Bad Request"))
                .andExpect(jsonPath("$.message").value("Blocked by wall"));

        mockMvc.perform(get("/test/bad-request-null"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Bad Request"))
                .andExpect(jsonPath("$.message").value("Bad Request"));
    }

    @Test
    void mapsMalformedJsonAndTypeMismatchTo400() throws Exception {
        mockMvc.perform(post("/test/payload")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{invalid-json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Bad Request"))
                .andExpect(jsonPath("$.message").value("Malformed request payload or parameter"));

        mockMvc.perform(get("/test/number/not-an-int"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Bad Request"))
                .andExpect(jsonPath("$.message").value("Malformed request payload or parameter"));
    }

    @Test
    void mapsIllegalStateTo409Conflict() throws Exception {
        mockMvc.perform(get("/test/conflict"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.error").value("Conflict"))
                .andExpect(jsonPath("$.message").value("Game already finished"));
    }

    @Test
    void mapsUnexpectedExceptionTo500InternalServerError() throws Exception {
        mockMvc.perform(get("/test/unexpected"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.error").value("Internal Server Error"))
                .andExpect(jsonPath("$.message").value("An unexpected error occurred"));
    }

    @RestController
    private static class FailingController {
        @GetMapping("/test/not-found")
        String notFound() {
            throw new NoSuchElementException("Session missing");
        }

        @GetMapping("/test/not-found-blank")
        String notFoundBlank() {
            throw new NoSuchElementException("   ");
        }

        @GetMapping("/test/bad-request")
        String badRequest() {
            throw new IllegalArgumentException("Blocked by wall");
        }

        @GetMapping("/test/bad-request-null")
        String badRequestNull() {
            throw new IllegalArgumentException((String) null);
        }

        @PostMapping("/test/payload")
        String payload(@RequestBody SamplePayload body) {
            return body.value();
        }

        @GetMapping("/test/number/{id}")
        int number(@PathVariable int id) {
            return id;
        }

        @GetMapping("/test/conflict")
        String conflict() {
            throw new IllegalStateException("Game already finished");
        }

        @GetMapping("/test/unexpected")
        String unexpected() {
            throw new RuntimeException("Boom");
        }
    }

    private record SamplePayload(String value) {}
}
