package com.nextstep.ai.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Maps directly onto the JSON the Question Generator system prompt asks
 * the LLM to return:
 * { "question": "...", "questionType": "technical|behavioral|role-specific|follow-up" }
 */
@Data
@NoArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class QuestionGenerationResult {
    private String question;
    private String questionType;
}
