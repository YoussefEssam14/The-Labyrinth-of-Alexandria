package com.alexu.cse223.labyrinth.config;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.core.io.support.ResourcePatternResolver;
import org.springframework.util.StringUtils;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import com.alexu.cse223.labyrinth.adapter.JsonMazeAdapter;
import com.alexu.cse223.labyrinth.adapter.LegacyTextMazeAdapter;
import com.alexu.cse223.labyrinth.domain.strategy.LevelRegistry;
import com.alexu.cse223.labyrinth.facade.GameFacade;
import com.alexu.cse223.labyrinth.repository.GameRegistry;

/**
 * Spring Web and application wiring configuration: enables CORS for the Angular client and
 * exposes {@link GameRegistry}, {@link LevelRegistry}, and {@link GameFacade} beans populated
 * with classpath maze definitions.
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {
    private static final String API_PATH_PATTERN = "/api/**";
    private static final String FRONTEND_ORIGIN = "http://localhost:4200";
    private static final String JSON_MAZES_PATTERN = "classpath*:mazes/*.json";
    private static final String TXT_MAZES_PATTERN = "classpath*:mazes/*.txt";

    /**
     * Configures Cross-Origin Resource Sharing (CORS) for REST endpoints under {@code /api/**}.
     *
     * @param registry Spring {@link CorsRegistry} to configure
     */
    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping(API_PATH_PATTERN)
                .allowedOrigins(FRONTEND_ORIGIN)
                .allowedMethods("GET", "POST", "DELETE", "OPTIONS")
                .allowedHeaders("*");
    }

    /**
     * Exposes the singleton {@link GameRegistry} and populates its maze catalogue from classpath
     * {@code .json} and {@code .txt} resources under {@code mazes/}.
     *
     * @return populated {@link GameRegistry} singleton instance
     * @throws IOException if reading a classpath maze resource fails
     */
    @Bean
    public GameRegistry gameRegistry() throws IOException {
        GameRegistry registry = GameRegistry.getInstance();
        ResourcePatternResolver resolver = new PathMatchingResourcePatternResolver();

        for (Resource resource : resolver.getResources(JSON_MAZES_PATTERN)) {
            registry.registerMaze(new JsonMazeAdapter(resource.getContentAsString(StandardCharsets.UTF_8)));
        }

        for (Resource resource : resolver.getResources(TXT_MAZES_PATTERN)) {
            registerTextMaze(registry, resource);
        }

        return registry;
    }

    /**
     * Creates the {@link LevelRegistry} pre-populated with default difficulty strategies.
     *
     * @return configured {@link LevelRegistry}
     */
    @Bean
    public LevelRegistry levelRegistry() {
        return new LevelRegistry();
    }

    /**
     * Creates the application {@link GameFacade} wired with the maze/session registry and
     * difficulty registry.
     *
     * @param registry shared {@link GameRegistry}
     * @param levels   difficulty {@link LevelRegistry}
     * @return configured {@link GameFacade}
     */
    @Bean
    public GameFacade gameFacade(GameRegistry registry, LevelRegistry levels) {
        return new GameFacade(registry, levels);
    }

    private void registerTextMaze(GameRegistry registry, Resource resource) throws IOException {
        String filename = resource.getFilename();
        String baseName = StringUtils.stripFilenameExtension(filename);
        if (baseName == null || !baseName.contains("-")) {
            throw new IllegalArgumentException("Text maze filename must follow '<id>-<name>.txt': " + filename);
        }
        String[] parts = baseName.split("-", 2);
        int mazeId = Integer.parseInt(parts[0].trim());
        String mazeName = formatMazeName(parts[1]);
        List<String> lines = resource.getContentAsString(StandardCharsets.UTF_8).lines().toList();
        registry.registerMaze(new LegacyTextMazeAdapter(mazeId, mazeName, lines));
    }

    private String formatMazeName(String rawName) {
        String cleaned = rawName.replace('-', ' ').replace('_', ' ').trim();
        if (cleaned.isEmpty()) {
            throw new IllegalArgumentException("Maze name must not be blank");
        }
        return Arrays.stream(cleaned.split("\\s+"))
                .map(word -> Character.toUpperCase(word.charAt(0))
                        + word.substring(1).toLowerCase(Locale.ROOT))
                .collect(Collectors.joining(" "));
    }
}