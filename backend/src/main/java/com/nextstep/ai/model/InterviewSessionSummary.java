package com.nextstep.ai.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "interview_session_summaries")
public class InterviewSessionSummary {

    @Id
    private String id;

    private String sessionId;

    private int overallScore;
    private String topStrength;
    private String topAreaToWorkOn;
    private String nextStepSuggestion;
}
