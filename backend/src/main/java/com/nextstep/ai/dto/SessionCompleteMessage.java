package com.nextstep.ai.dto;

import lombok.Builder;
import lombok.Value;

/**
 * Server -> Client payload pushed to /topic/interview/{sessionId}
 * { type: "SESSION_COMPLETE", summary }
 */
@Value
@Builder
public class SessionCompleteMessage {

    @Builder.Default
    String type = "SESSION_COMPLETE";

    SummaryResult summary;
}
