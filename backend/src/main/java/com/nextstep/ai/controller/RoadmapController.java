package com.nextstep.ai.controller;

import com.nextstep.ai.model.LearningRoadmap;
import com.nextstep.ai.model.User;
import com.nextstep.ai.service.RoadmapService;
import com.nextstep.ai.service.UserService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/roadmap")
public class RoadmapController {

    private final RoadmapService roadmapService;
    private final UserService userService;

    public RoadmapController(RoadmapService roadmapService, UserService userService) {
        this.roadmapService = roadmapService;
        this.userService = userService;
    }

    @PostMapping("/generate")
    public ResponseEntity<?> generateRoadmap(
            @RequestBody Map<String, Integer> requestBody,
            Principal principal) {

        User user = userService.findByEmail(principal.getName());
        if (user == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));

        Integer hoursPerWeek = requestBody.get("hoursPerWeek");
        if (hoursPerWeek == null || hoursPerWeek <= 0) {
            return ResponseEntity.badRequest().body(
                    Map.of("error", "Hours per week must be a positive number."));
        }

        try {
            LearningRoadmap roadmap = roadmapService.generateRoadmap(user.getId(), hoursPerWeek);
            return ResponseEntity.ok(roadmap);
        } catch (IllegalArgumentException e) {
            // Pre-condition not met (no resume / no skill gap) — 400
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            // LLM failure, DB error, etc. — log the full cause, return friendly message
            log.error("Roadmap generation failed for user {}", user.getId(), e);
            // Walk to the root cause for the most useful message
            Throwable root = e;
            while (root.getCause() != null) root = root.getCause();
            String detail = root.getMessage() != null ? root.getMessage() : root.getClass().getSimpleName();
            return ResponseEntity.internalServerError().body(Map.of(
                    "error", "Couldn't build your plan right now — try again in a moment.",
                    "detail", detail));
        }
    }

    @GetMapping("/current")
    public ResponseEntity<?> getCurrentRoadmap(Principal principal) {
        User user = userService.findByEmail(principal.getName());
        if (user == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));

        return roadmapService.getCurrentRoadmap(user.getId())
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
