package com.nextstep.ai.dto;

import lombok.Builder;
import lombok.Value;

/**
 * Server -> Client payload pushed to /topic/interview/{sessionId} when
 * something goes wrong (e.g. the LLM call fails). Lets the UI show a
 * friendly inline error instead of just hanging on a typing indicator.
 */
@Value
@Builder
public class ErrorMessage {

    @Builder.Default
    String type = "ERROR";

    String message;
}
