package com.nextstep.ai.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Phase 5 — Wrapper around the ChromaDB REST API.
 *
 * Uses Chroma's built-in default embedding function (all-MiniLM-L6-v2),
 * so we send raw text and Chroma handles vectorisation internally.
 * No separate embedding sidecar needed.
 *
 * Three collections:
 *   job_roles          - semantic career recommendation retrieval
 *   learning_resources - semantic course retrieval for skill gaps
 *   interview_memory   - per-session answer storage for contextual follow-up
 *
 * All calls have a 5s timeout and fail-safe returns (empty list / log warn)
 * so Chroma being down never crashes the main application flow.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ChromaService {

    @Qualifier("chromaWebClient")
    private final WebClient chromaWebClient;

    private final ObjectMapper objectMapper;

    private static final Duration TIMEOUT = Duration.ofSeconds(5);

    // -----------------------------------------------------------------------
    // Collection bootstrap
    // -----------------------------------------------------------------------

    public void ensureCollection(String collectionName) {
        try {
            ObjectNode body = objectMapper.createObjectNode();
            body.put("name", collectionName);
            ObjectNode metadata = objectMapper.createObjectNode();
            metadata.put("hnsw:space", "cosine");
            body.set("metadata", metadata);

            chromaWebClient.post()
                    .uri("/api/v1/collections")
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(JsonNode.class)
                    .timeout(TIMEOUT)
                    .block();

            log.info("ChromaDB collection ready: {}", collectionName);
        } catch (WebClientResponseException e) {
            if (e.getStatusCode() == HttpStatus.CONFLICT) {
                log.debug("ChromaDB collection already exists: {}", collectionName);
            } else {
                log.warn("ChromaDB ensureCollection failed for '{}': {}", collectionName, e.getMessage());
            }
        } catch (Exception e) {
            log.warn("ChromaDB unreachable while ensuring collection '{}': {}", collectionName, e.getMessage());
        }
    }

    // -----------------------------------------------------------------------
    // Write
    // -----------------------------------------------------------------------

    /**
     * Embeds {@code text} using Chroma's built-in embeddings and stores it
     * under {@code documentId}. Silently skips if the ID already exists
     * (idempotent — safe to call on every restart).
     */
    public void embedAndStore(String collectionName,
                              String documentId,
                              String text,
                              Map<String, String> metadata) {
        try {
            String collectionId = getCollectionId(collectionName);
            if (collectionId == null) {
                log.warn("Cannot store document — collection not found: {}", collectionName);
                return;
            }

            ObjectNode body = objectMapper.createObjectNode();

            ArrayNode ids = objectMapper.createArrayNode();
            ids.add(documentId);
            body.set("ids", ids);

            ArrayNode documents = objectMapper.createArrayNode();
            documents.add(text);
            body.set("documents", documents);

            if (metadata != null && !metadata.isEmpty()) {
                ArrayNode metadatasArr = objectMapper.createArrayNode();
                ObjectNode metaNode = objectMapper.createObjectNode();
                metadata.forEach(metaNode::put);
                metadatasArr.add(metaNode);
                body.set("metadatas", metadatasArr);
            }

            chromaWebClient.post()
                    .uri("/api/v1/collections/{id}/add", collectionId)
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(JsonNode.class)
                    .timeout(TIMEOUT)
                    .block();

        } catch (WebClientResponseException e) {
            if (e.getStatusCode() == HttpStatus.CONFLICT) {
                log.debug("Document '{}' already in '{}', skipping.", documentId, collectionName);
            } else {
                log.warn("ChromaDB add failed [{}/{}]: {}", collectionName, documentId, e.getMessage());
            }
        } catch (Exception e) {
            log.warn("ChromaDB embedAndStore error [{}/{}]: {}", collectionName, documentId, e.getMessage());
        }
    }

    // -----------------------------------------------------------------------
    // Read
    // -----------------------------------------------------------------------

    /**
     * Returns the {@code topK} most semantically similar documents.
     * Returns an empty list (never throws) when Chroma is unreachable.
     */
    public List<ChromaResult> querySimilar(String collectionName, String queryText, int topK) {
        List<ChromaResult> results = new ArrayList<>();
        try {
            String collectionId = getCollectionId(collectionName);
            if (collectionId == null) {
                log.warn("Cannot query — collection not found: {}", collectionName);
                return results;
            }

            ObjectNode body = objectMapper.createObjectNode();
            ArrayNode queryTexts = objectMapper.createArrayNode();
            queryTexts.add(queryText);
            body.set("query_texts", queryTexts);
            body.put("n_results", topK);

            ArrayNode include = objectMapper.createArrayNode();
            include.add("documents");
            include.add("metadatas");
            include.add("distances");
            body.set("include", include);

            JsonNode response = chromaWebClient.post()
                    .uri("/api/v1/collections/{id}/query", collectionId)
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(JsonNode.class)
                    .timeout(TIMEOUT)
                    .block();

            if (response == null) return results;

            JsonNode idRows       = response.path("ids");
            JsonNode docRows      = response.path("documents");
            JsonNode metaRows     = response.path("metadatas");
            JsonNode distanceRows = response.path("distances");

            if (idRows.isArray() && idRows.size() > 0) {
                JsonNode ids       = idRows.get(0);
                JsonNode docs      = docRows.isArray() && docRows.size() > 0 ? docRows.get(0) : objectMapper.createArrayNode();
                JsonNode metas     = metaRows.isArray() && metaRows.size() > 0 ? metaRows.get(0) : objectMapper.createArrayNode();
                JsonNode distances = distanceRows.isArray() && distanceRows.size() > 0 ? distanceRows.get(0) : objectMapper.createArrayNode();

                for (int i = 0; i < ids.size(); i++) {
                    String id       = ids.get(i).asText();
                    String document = docs.size() > i ? docs.get(i).asText("") : "";
                    double distance = distances.size() > i ? distances.get(i).asDouble(1.0) : 1.0;

                    Map<String, String> meta = new HashMap<>();
                    if (metas.size() > i && metas.get(i).isObject()) {
                        metas.get(i).fields().forEachRemaining(e ->
                                meta.put(e.getKey(), e.getValue().asText("")));
                    }
                    results.add(new ChromaResult(id, document, meta, distance));
                }
            }
        } catch (Exception e) {
            log.warn("ChromaDB querySimilar error [{}]: {}", collectionName, e.getMessage());
        }
        return results;
    }

    // -----------------------------------------------------------------------
    // Internal helpers
    // -----------------------------------------------------------------------

    private String getCollectionId(String collectionName) {
        try {
            JsonNode response = chromaWebClient.get()
                    .uri("/api/v1/collections/{name}", collectionName)
                    .retrieve()
                    .bodyToMono(JsonNode.class)
                    .timeout(TIMEOUT)
                    .block();
            if (response != null && response.has("id")) {
                return response.get("id").asText();
            }
        } catch (WebClientResponseException e) {
            if (e.getStatusCode() != HttpStatus.NOT_FOUND) {
                log.warn("ChromaDB getCollectionId error [{}]: {}", collectionName, e.getMessage());
            }
        } catch (Exception e) {
            log.warn("ChromaDB unreachable fetching id for '{}': {}", collectionName, e.getMessage());
        }
        return null;
    }

    // -----------------------------------------------------------------------
    // Result type
    // -----------------------------------------------------------------------

    public record ChromaResult(
            String id,
            String document,
            Map<String, String> metadata,
            double distance) {

        public String meta(String key, String defaultValue) {
            return metadata.getOrDefault(key, defaultValue);
        }
    }
}
