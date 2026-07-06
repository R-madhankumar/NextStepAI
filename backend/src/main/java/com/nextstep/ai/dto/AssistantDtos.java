package com.nextstep.ai.dto;

import lombok.Data;

import java.util.List;

/**
 * DTOs for the floating assistant chat widget.
 *
 * Design: stateless per request — the full conversation history is sent by
 * the frontend each turn. This mirrors how you'd call an LLM API directly
 * and keeps the backend session-free (no server-side state to manage or expire).
 */
public class AssistantDtos {

    @Data
    public static class ChatMessage {
        private String role;    // "user" or "assistant"
        private String content;
    }

    @Data
    public static class ChatRequest {
        // Full running conversation sent fresh each time.
        // The system prompt is NOT included here - AssistantAgent prepends it.
        private List<ChatMessage> history;
        private String message;
    }

    @Data
    public static class ChatResponse {
        private final String reply;
    }
}
