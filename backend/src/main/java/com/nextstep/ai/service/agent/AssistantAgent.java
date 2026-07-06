package com.nextstep.ai.service.agent;

import com.nextstep.ai.dto.AssistantDtos.ChatMessage;
import com.nextstep.ai.prompt.AssistantPrompts;
import com.nextstep.ai.service.GroqChatClient;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * ASSISTANT AGENT — floating in-app chat widget.
 *
 * Separate from the career/resume/interview agents intentionally:
 * - Different job: answers platform doubts & interprets results, not
 *   structured career analysis.
 * - Different prompt style: conversational, not JSON-output.
 * - Different temperature: slightly higher (0.6) to avoid canned-sounding
 *   repeated answers, which the system prompt explicitly warns against.
 *
 * Stateless design: the full conversation history is sent by the frontend
 * on each request, so this bean has no per-user session state to manage.
 */
@Service
@RequiredArgsConstructor
public class AssistantAgent {

    private final GroqChatClient groqChatClient;

    public String reply(List<ChatMessage> history, String newMessage) {
        // Convert DTOs to the plain Map<String,String> shape GroqChatClient expects
        List<Map<String, String>> formattedHistory = history.stream()
                .map(m -> Map.of("role", m.getRole(), "content", m.getContent()))
                .collect(Collectors.toCollection(java.util.ArrayList::new));

        // Append the new user message so the model sees it as part of the turn
        formattedHistory.add(Map.of("role", "user", "content", newMessage));

        // Slightly higher temperature than the structured agents - this is a
        // conversation, not a scored report, so natural variance is welcome and
        // helps avoid the "same canned response" problem the system prompt warns about.
        return groqChatClient.chat(AssistantPrompts.ASSISTANT_SYSTEM, formattedHistory, 0.6);
    }
}
