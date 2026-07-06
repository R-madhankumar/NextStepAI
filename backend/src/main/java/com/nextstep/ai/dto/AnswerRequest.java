package com.nextstep.ai.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/**
 * Client -> Server payload sent to /app/interview/{sessionId}/answer
 */
@Data
public class AnswerRequest {

    @NotBlank
    private String answerText;
}
