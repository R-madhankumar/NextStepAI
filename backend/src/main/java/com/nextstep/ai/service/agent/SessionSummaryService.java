package com.nextstep.ai.service.agent;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.nextstep.ai.dto.SummaryResult;
import com.nextstep.ai.model.InterviewExchange;
import com.nextstep.ai.model.InterviewSession;
import com.nextstep.ai.prompt.InterviewPrompts;
import com.nextstep.ai.service.GroqChatClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Wraps up the mock interview with a short, plain-language summary -
 * "like a coach wrapping up a practice session face to face".
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SessionSummaryService {

    private final GroqChatClient groqChatClient;
    private final ObjectMapper objectMapper;

    public SummaryResult summarize(InterviewSession session, List<InterviewExchange> exchanges) {
        String systemPrompt = InterviewPrompts.sessionSummarySystemPrompt();

        String transcript = exchanges.stream()
                .map(e -> "Q: %s\nA: %s\nScore: %d".formatted(e.getQuestionText(), e.getAnswerText(), e.getScore() == null ? 0 : e.getScore()))
                .collect(Collectors.joining("\n\n"));

        String userPrompt = """
                Role interviewed for: %s (%s, %s)

                Full exchange log:
                %s
                """.formatted(session.getRole(), session.getExperienceLevel(), session.getCompanyType(), transcript);

        String raw = groqChatClient.completeJson(systemPrompt, userPrompt);
        return parse(raw, exchanges);
    }

    private SummaryResult parse(String json, List<InterviewExchange> exchanges) {
        try {
            SummaryResult result = objectMapper.readValue(json, SummaryResult.class);
            result.setOverallScore(Math.max(0, Math.min(100, result.getOverallScore())));
            return result;
        } catch (Exception e) {
            log.warn("Failed to parse summary response, falling back. Raw: {}", json, e);
            int avg = (int) Math.round(exchanges.stream()
                    .mapToInt(ex -> ex.getScore() == null ? 0 : ex.getScore())
                    .average()
                    .orElse(60));
            SummaryResult fallback = new SummaryResult();
            fallback.setOverallScore(avg);
            fallback.setTopStrength("You communicated your answers clearly.");
            fallback.setTopAreaToWorkOn("Back up your answers with more specific examples.");
            fallback.setNextStepSuggestion("Practice STAR-format answers for behavioral questions.");
            return fallback;
        }
    }
}
