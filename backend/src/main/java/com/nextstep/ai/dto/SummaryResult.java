package com.nextstep.ai.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Maps directly onto the JSON the Session Summary system prompt asks the
 * LLM to return:
 * {
 *   "overallScore": number (0-100),
 *   "topStrength": "...",
 *   "topAreaToWorkOn": "...",
 *   "nextStepSuggestion": "..."
 * }
 */
@Data
@NoArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class SummaryResult {
    private int overallScore;
    private String topStrength;
    private String topAreaToWorkOn;
    private String nextStepSuggestion;
}
