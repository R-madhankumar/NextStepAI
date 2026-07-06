package com.nextstep.ai.service.agent;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.nextstep.ai.dto.EvaluationResult;
import com.nextstep.ai.model.InterviewSession;
import com.nextstep.ai.prompt.InterviewPrompts;
import com.nextstep.ai.service.GroqChatClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * Response Evaluator half of Agent 3.
 * This is the "keep it simple" prompt that matters most - the model is
 * hard-capped to 3 short sentences total, plain words, one thing to improve.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ResponseEvaluatorService {

    private final GroqChatClient groqChatClient;
    private final ObjectMapper objectMapper;

    public EvaluationResult evaluate(InterviewSession session, String question, String answer) {
        String systemPrompt = InterviewPrompts.responseEvaluatorSystemPrompt();

        String userPrompt = """
                Role: %s (%s level, %s)
                Question asked: %s
                Candidate's answer: %s
                """.formatted(session.getRole(), session.getExperienceLevel(), session.getCompanyType(),
                question, answer);

        String raw = groqChatClient.completeJson(systemPrompt, userPrompt);
        return parse(raw);
    }

    private EvaluationResult parse(String json) {
        try {
            EvaluationResult result = objectMapper.readValue(json, EvaluationResult.class);
            // Defensive clamp in case the model drifts outside 0-100.
            result.setScore(Math.max(0, Math.min(100, result.getScore())));
            return result;
        } catch (Exception e) {
            log.warn("Failed to parse evaluator response, falling back. Raw: {}", json, e);
            EvaluationResult fallback = new EvaluationResult();
            fallback.setScore(60);
            fallback.setWhatWasGood("You got the main idea across.");
            fallback.setOneThingToImprove("Add one concrete example next time.");
            fallback.setEncouragement("Keep going, you're doing fine.");
            fallback.setShouldFollowUp(false);
            return fallback;
        }
    }
}
