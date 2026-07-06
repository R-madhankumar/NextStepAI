package com.nextstep.ai.controller;

import com.nextstep.ai.service.ChromaSeeder;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

/**
 * Phase 5 — Admin utilities.
 *
 * POST /api/admin/seed-chroma
 *   Triggers a manual re-seed of ChromaDB collections.
 *   Useful after wiping the Chroma volume during development, or on first
 *   deploy when the @PostConstruct seed ran before ChromaDB was healthy.
 *
 * Protected by JWT auth via SecurityConfig (same as all /api/** routes).
 */
@Slf4j
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final ChromaSeeder chromaSeeder;

    @PostMapping("/seed-chroma")
    public ResponseEntity<Map<String, Object>> seedChroma() {
        log.info("Manual ChromaDB re-seed triggered via /api/admin/seed-chroma");
        try {
            chromaSeeder.reseed();
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "ChromaDB collections seeded successfully.",
                    "timestamp", Instant.now().toString()
            ));
        } catch (Exception e) {
            log.error("Manual re-seed failed", e);
            return ResponseEntity.internalServerError().body(Map.of(
                    "status", "error",
                    "message", "Re-seed failed: " + e.getMessage(),
                    "timestamp", Instant.now().toString()
            ));
        }
    }
}
