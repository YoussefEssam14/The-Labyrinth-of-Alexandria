package com.alexu.cse223.labyrinth.adapter;

import java.util.Locale;
import java.util.Objects;

import com.alexu.cse223.labyrinth.domain.creation.MazeBuilder;
import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.MazeSummary;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * {@link MazeSource} adapter that parses a JSON maze definition into a validated {@link Maze}
 * via {@link MazeBuilder}.
 */
public class JsonMazeAdapter implements MazeSource {
    private static final ObjectMapper MAPPER = new ObjectMapper();

    private final MazeSummary summary;
    private final JsonNode root;

    /**
     * Adapts a JSON maze definition into a {@link MazeSource} with explicit ID and title.
     *
     * @param mazeId positive unique maze identifier
     * @param name   non-blank human-readable maze title
     * @param json   non-blank JSON payload containing {@code width}, {@code height}, {@code cells},
     *               and optional {@code loopholePairs}
     * @throws NullPointerException     if {@code name} or {@code json} is {@code null}
     * @throws IllegalArgumentException if {@code mazeId <= 0}, {@code name}/{@code json} is blank,
     *                                  or {@code json} is malformed or missing valid dimensions
     */
    public JsonMazeAdapter(int mazeId, String name, String json) {
        this(mazeId, name, parseRoot(json));
    }

    /**
     * Adapts a self-describing JSON maze definition that carries its own {@code id} and {@code name}.
     *
     * @param json non-blank JSON payload containing {@code id}, {@code name}, {@code width},
     *             {@code height}, {@code cells}, and optional {@code loopholePairs}
     * @throws NullPointerException     if {@code json} is {@code null}
     * @throws IllegalArgumentException if {@code json} is blank, malformed, or missing valid metadata
     */
    public JsonMazeAdapter(String json) {
        this(parseRoot(json));
    }

    private JsonMazeAdapter(JsonNode root) {
        this(requirePositiveInt(root, "id"), readName(root), root);
    }

    private JsonMazeAdapter(int mazeId, String name, JsonNode root) {
        if (mazeId <= 0) {
            throw new IllegalArgumentException("mazeId must be positive: " + mazeId);
        }
        Objects.requireNonNull(name, "name must not be null");
        if (name.isBlank()) {
            throw new IllegalArgumentException("name must not be blank");
        }

        int width = requirePositiveInt(root, "width");
        int height = requirePositiveInt(root, "height");
        this.summary = new MazeSummary(mazeId, name, width, height);
        this.root = root;
    }

    /**
     * {@inheritDoc}
     */
    @Override
    public int id() {
        return summary.getId();
    }

    /**
     * {@inheritDoc}
     */
    @Override
    public MazeSummary metadata() {
        return summary;
    }

    /**
     * Parses the JSON payload into a validated {@link Maze} via {@link MazeBuilder}.
     *
     * @return validated {@link Maze} instance
     * @throws IllegalArgumentException if the JSON structure, cell types, or loophole pairs are invalid
     */
    @Override
    public Maze load() {
        int width = summary.getWidth();
        int height = summary.getHeight();

        JsonNode cellsNode = root.get("cells");
        if (cellsNode == null || !cellsNode.isArray() || cellsNode.size() != height) {
            throw new IllegalArgumentException("cells must be an array with " + height + " rows");
        }

        MazeBuilder builder = new MazeBuilder().size(width, height);
        for (int y = 0; y < height; y++) {
            JsonNode rowNode = cellsNode.get(y);
            if (rowNode == null || !rowNode.isArray() || rowNode.size() != width) {
                throw new IllegalArgumentException("row " + y + " must have length " + width);
            }
            for (int x = 0; x < width; x++) {
                JsonNode cellNode = rowNode.get(x);
                if (cellNode == null || !cellNode.isTextual()) {
                    throw new IllegalArgumentException("cell at (" + x + ", " + y + ") must be a text CellType");
                }
                builder.tile(new Position(x, y), parseCellType(cellNode.asText(), x, y));
            }
        }

        JsonNode pairsNode = root.get("loopholePairs");
        if (pairsNode != null && !pairsNode.isNull()) {
            if (!pairsNode.isArray()) {
                throw new IllegalArgumentException("loopholePairs must be an array");
            }
            for (JsonNode pairNode : pairsNode) {
                if (!pairNode.isArray() || pairNode.size() != 2) {
                    throw new IllegalArgumentException("each loophole pair must contain exactly 2 positions");
                }
                builder.pairLoopholes(parsePosition(pairNode.get(0)), parsePosition(pairNode.get(1)));
            }
        }

        return builder.build();
    }

    private static JsonNode parseRoot(String json) {
        Objects.requireNonNull(json, "json must not be null");
        if (json.isBlank()) {
            throw new IllegalArgumentException("json must not be blank");
        }
        try {
            JsonNode root = MAPPER.readTree(json);
            if (root == null || !root.isObject()) {
                throw new IllegalArgumentException("Maze JSON root must be an object");
            }
            return root;
        } catch (JsonProcessingException e) {
            throw new IllegalArgumentException("Invalid maze JSON: " + e.getMessage(), e);
        }
    }

    private static String readName(JsonNode root) {
        JsonNode nameNode = root.get("name");
        if (nameNode == null || !nameNode.isTextual() || nameNode.asText().isBlank()) {
            throw new IllegalArgumentException("name must be a non-blank string");
        }
        return nameNode.asText();
    }

    private static int requirePositiveInt(JsonNode node, String field) {
        JsonNode value = node.get(field);
        if (value == null || !value.isIntegralNumber() || value.asInt() <= 0) {
            throw new IllegalArgumentException(field + " must be a positive integer");
        }
        return value.asInt();
    }

    private static CellType parseCellType(String raw, int x, int y) {
        try {
            return CellType.valueOf(raw.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Unknown CellType '" + raw + "' at (" + x + ", " + y + ")", e);
        }
    }

    private static Position parsePosition(JsonNode node) {
        if (node == null || !node.isObject()) {
            throw new IllegalArgumentException("loophole endpoint must be an object with x and y");
        }
        JsonNode xNode = node.get("x");
        JsonNode yNode = node.get("y");
        if (xNode == null || !xNode.isIntegralNumber() || yNode == null || !yNode.isIntegralNumber()) {
            throw new IllegalArgumentException("loophole endpoint must have integer x and y");
        }
        return new Position(xNode.asInt(), yNode.asInt());
    }
}
