package com.nextstep.ai.controller;

import com.nextstep.ai.dto.AssistantDtos.ChatRequest;
import com.nextstep.ai.dto.AssistantDtos.ChatResponse;
import com.nextstep.ai.service.agent.AssistantAgent;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoint for the floating assistant chat widget.
 *
 * POST /api/assistant/chat
 *   Request:  { history: [{role, content}, ...], message: "..." }
 *   Response: { reply: "..." }
 *
 * Protected by JWT (the widget only renders post-login, so this is fine).
 * Stateless — full conversation history is sent by the client each turn.
 */
@RestController
@RequestMapping("/api/assistant")
@RequiredArgsConstructor
public class AssistantController {

    private final AssistantAgent assistantAgent;

    @PostMapping("/chat")
    public ChatResponse chat(@RequestBody ChatRequest request) {
        String reply = assistantAgent.reply(request.getHistory(), request.getMessage());
        return new ChatResponse(reply);
    }
}
