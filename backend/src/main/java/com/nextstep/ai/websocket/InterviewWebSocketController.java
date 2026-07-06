package com.nextstep.ai.websocket;

import com.nextstep.ai.dto.AnswerRequest;
import com.nextstep.ai.dto.ErrorMessage;
import com.nextstep.ai.dto.StartInterviewRequest;
import com.nextstep.ai.service.agent.InterviewCoachAgent;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

/**
 * STOMP handlers for Agent 3 — Mock Interview Coach.
 *
 * Protocol:
 *   Client → Server  /app/interview/{sessionId}/start   StartInterviewRequest
 *   Client → Server  /app/interview/{sessionId}/answer  AnswerRequest
 *   Server → Client  /topic/interview/{sessionId}       QUESTION | FEEDBACK | SESSION_COMPLETE | ERROR
 *
 * Phase 5 change:
 *   Error payloads now carry the real exception message so the frontend can
 *   surface it to the user instead of showing a generic fixed string.
 *   The full stack trace is still logged at ERROR level for debugging.
 */
@Slf4j
@Controller
@RequiredArgsConstructor
public class InterviewWebSocketController {

    private static final String TOPIC_PREFIX = "/topic/interview/";

    private final InterviewCoachAgent interviewCoachAgent;
    private final SimpMessagingTemplate messagingTemplate;

    @MessageMapping("/interview/{sessionId}/start")
    public void start(
            @DestinationVariable String sessionId,
            @Valid @Payload StartInterviewRequest request) {

        log.info("▶ start session={} role='{}' level='{}'",
                sessionId, request.getRole(), request.getExperienceLevel());
        try {
            var firstQuestion = interviewCoachAgent.startSession(sessionId, request);
            messagingTemplate.convertAndSend(TOPIC_PREFIX + sessionId, firstQuestion);
        } catch (Exception e) {
            log.error("✖ start failed session={}", sessionId, e);
            // Send the real message so the frontend can show it to the user
            sendError(sessionId, "Couldn't start the interview: " + rootCause(e));
        }
    }

    @MessageMapping("/interview/{sessionId}/answer")
    public void answer(
            @DestinationVariable String sessionId,
            @Valid @Payload AnswerRequest request) {

        log.info("▶ answer session={} length={}", sessionId, request.getAnswerText().length());
        try {
            var turn = interviewCoachAgent.submitAnswer(sessionId, request.getAnswerText());

            // Feedback first, then either the next question or the session summary
            messagingTemplate.convertAndSend(TOPIC_PREFIX + sessionId, turn.feedback());
            turn.nextQuestion().ifPresent(
                    q -> messagingTemplate.convertAndSend(TOPIC_PREFIX + sessionId, q));
            turn.sessionComplete().ifPresent(
                    c -> messagingTemplate.convertAndSend(TOPIC_PREFIX + sessionId, c));

        } catch (Exception e) {
            log.error("✖ answer failed session={}", sessionId, e);
            sendError(sessionId, "Couldn't score that answer: " + rootCause(e));
        }
    }

    // -----------------------------------------------------------------------

    private void sendError(String sessionId, String message) {
        messagingTemplate.convertAndSend(
                TOPIC_PREFIX + sessionId,
                ErrorMessage.builder().message(message).build());
    }

    /**
     * Walks the exception chain to find the deepest root cause message.
     * This is the most informative string to show the user — e.g. "401
     * Unauthorized" from Groq is buried three levels down in a wrapped
     * RuntimeException from InterviewCoachAgent.
     */
    private String rootCause(Throwable t) {
        Throwable current = t;
        while (current.getCause() != null) {
            current = current.getCause();
        }
        String msg = current.getMessage();
        return (msg != null && !msg.isBlank()) ? msg : current.getClass().getSimpleName();
    }
}
