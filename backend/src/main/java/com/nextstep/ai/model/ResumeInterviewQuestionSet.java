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
@Document(collection = "resume_interview_question_sets")
public class ResumeInterviewQuestionSet {
    @Id
    private String id;
    private String resumeId;
    private List<InterviewQuestion> questions;
    private long createdAt;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class InterviewQuestion {
        private String question;
        private String basedOn;
        private String type; // technical | behavioral | clarifying | red-flag-probe
        private String whatAGoodAnswerIncludes;
        private String difficulty; // easy | medium | hard — added for grouped display
    }
}
