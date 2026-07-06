package com.nextstep.ai.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Document(collection = "learning_roadmaps")
public class LearningRoadmap {
    @Id
    private String id;
    private String userId;
    private int hoursPerWeek;
    private int totalDurationWeeks;
    private List<RoadmapPhase> phases;
    private List<String> successMetrics;
    private boolean generatedByFallback;
    private long createdAt;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class RoadmapPhase {
        private String phaseName;
        private String weeks;
        private List<String> focusSkills;
        private List<String> milestones;
        private List<RoadmapResource> resources;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class RoadmapResource {
        private String title;
        private String platform;
        private String type; // course | tutorial | project
    }
}
