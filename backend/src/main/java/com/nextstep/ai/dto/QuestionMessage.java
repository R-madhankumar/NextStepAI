package com.nextstep.ai.dto;

import lombok.Builder;
import lombok.Value;

/**
 * Server -> Client payload pushed to /topic/interview/{sessionId}
 * { type: "QUESTION", text, questionType }
 */
@Value
@Builder
public class QuestionMessage {

    @Builder.Default
    String type = "QUESTION";

    String text;
    String questionType;
}
