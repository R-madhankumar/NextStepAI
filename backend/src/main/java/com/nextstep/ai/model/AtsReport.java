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
@Document(collection = "ats_reports")
public class AtsReport {
    @Id
    private String id;
    private String resumeId;
    private int atsScore;
    private List<String> formattingIssues;
    private List<String> matchedKeywords;
    private List<String> missingKeywords;
    private List<String> strengths;
    private List<String> weaknesses;
    private SectionFeedback sectionFeedback;
    private long createdAt;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SectionFeedback {
        private String summary;
        private String experience;
        private String skills;
        private String education;
    }
}
