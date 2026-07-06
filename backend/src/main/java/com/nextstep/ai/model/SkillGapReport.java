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
@Document(collection = "skill_gap_reports")
public class SkillGapReport {
    @Id
    private String id;
    private String resumeId;
    private List<String> currentSkills;
    private List<String> requiredSkillsForRole;
    private List<SkillGap> skillGaps;
    private long createdAt;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SkillGap {
        private String skill;
        private String whyItMatters;
        private String priority; // high | medium | low
        private List<RecommendedResource> recommendedResources;
        private String estimatedTimeToLearn;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class RecommendedResource {
        private String title;
        private String platform; // Coursera | YouTube | LinkedIn Learning | freeCodeCamp | Official Docs
        private String type; // course | tutorial | project | certification
    }
}
