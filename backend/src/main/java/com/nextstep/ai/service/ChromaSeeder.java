package com.nextstep.ai.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Phase 5 — Seeds ChromaDB with job roles and learning resources on startup.
 *
 * Idempotent: ChromaService.embedAndStore skips IDs that already exist, so
 * restarting the app never duplicates data.
 *
 * If ChromaDB is unreachable all errors are caught and logged as warnings —
 * the app starts normally and falls back to LLM-only behaviour.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class ChromaSeeder {

    private final ChromaService chromaService;
    private final ObjectMapper objectMapper;

    @Value("${chroma.collections.job-roles}")
    private String jobRolesCollection;

    @Value("${chroma.collections.learning-resources}")
    private String learningResourcesCollection;

    @Value("${chroma.collections.interview-memory}")
    private String interviewMemoryCollection;

    @PostConstruct
    public void seed() {
        log.info("ChromaSeeder — ensuring collections and seeding data...");
        chromaService.ensureCollection(jobRolesCollection);
        chromaService.ensureCollection(learningResourcesCollection);
        chromaService.ensureCollection(interviewMemoryCollection);

        seedCollection(jobRolesCollection, "seed/job_roles_seed.json",
                "title", "description", new String[]{"title"});

        seedCollection(learningResourcesCollection, "seed/learning_resources_seed.json",
                "title", "description", new String[]{"title", "platform", "type", "skill"});

        log.info("ChromaSeeder — done.");
    }

    private void seedCollection(String collectionName, String classpathFile,
                                String primaryField, String descriptionField,
                                String[] metadataFields) {
        try {
            ClassPathResource resource = new ClassPathResource(classpathFile);
            if (!resource.exists()) {
                log.warn("Seed file not found: {}", classpathFile);
                return;
            }
            try (InputStream is = resource.getInputStream()) {
                JsonNode array = objectMapper.readTree(is);
                if (!array.isArray()) return;

                int count = 0;
                for (JsonNode node : array) {
                    String id = node.path("id").asText(null);
                    if (id == null || id.isBlank()) continue;

                    String primary     = node.path(primaryField).asText("");
                    String description = node.path(descriptionField).asText("");
                    String text = primary.isBlank() ? description
                            : (description.isBlank() ? primary : primary + ". " + description);
                    if (text.isBlank()) continue;

                    Map<String, String> metadata = new LinkedHashMap<>();
                    for (String field : metadataFields) {
                        String val = node.path(field).asText("");
                        if (!val.isBlank()) metadata.put(field, val);
                    }
                    chromaService.embedAndStore(collectionName, id, text, metadata);
                    count++;
                }
                log.info("ChromaSeeder — submitted {} docs to '{}'", count, collectionName);
            }
        } catch (Exception e) {
            log.warn("ChromaSeeder failed for '{}': {}", collectionName, e.getMessage());
        }
    }

    /** Exposed for AdminController — manual re-seed after a volume wipe. */
    public void reseed() {
        log.info("ChromaSeeder — manual re-seed triggered.");
        seed();
    }
}
