package com.nextstep.ai.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Maps directly onto the JSON the Response Evaluator system prompt asks
 * the LLM to return:
 * {
 *   "score": number (0-100),
 *   "whatWasGood": "...",
 *   "oneThingToImprove": "...",
 *   "encouragement": "...",
 *   "shouldFollowUp": boolean
 * }
 */
@Data
@NoArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class EvaluationResult {
    private int score;
    private String whatWasGood;
    private String oneThingToImprove;
    private String encouragement;
    private boolean shouldFollowUp;
}
