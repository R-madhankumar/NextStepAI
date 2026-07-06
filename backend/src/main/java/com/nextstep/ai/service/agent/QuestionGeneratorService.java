package com.nextstep.ai.service.agent;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.nextstep.ai.dto.QuestionGenerationResult;
import com.nextstep.ai.model.InterviewSession;
import com.nextstep.ai.prompt.InterviewPrompts;
import com.nextstep.ai.service.GroqChatClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * Question Generator half of Agent 3.
 * Produces one role-specific question at a time, and - when given the
 * candidate's previous answer - digs into it as a natural follow-up.
 *
 * Phase 5: generateNextQuestion now accepts an optional memoryContext string
 * retrieved from ChromaDB so the model can avoid repeating topics already
 * covered in the session.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class QuestionGeneratorService {

    private final GroqChatClient groqChatClient;
    private final ObjectMapper objectMapper;

    /** Generates the opening question of the interview. */
    public QuestionGenerationResult generateOpeningQuestion(InterviewSession session) {
        String systemPrompt = InterviewPrompts.questionGeneratorSystemPrompt(
                session.getRole(), session.getCompanyType(), session.getExperienceLevel());
        String userPrompt = """
                This is the very first question of the interview. Start with something
                approachable - a warm-up or a role-specific opener. There is no previous
                answer to react to yet.
                """;
        return parse(groqChatClient.completeJson(systemPrompt, userPrompt));
    }

    /**
     * Generates the next question given the previous Q&A, whether the evaluator
     * flagged the answer as needing a probing follow-up, and optional ChromaDB
     * memory context containing semantically related past exchanges (Phase 5).
     *
     * @param memoryContext formatted string from ChromaDB, or "" if unavailable
     */
    public QuestionGenerationResult generateNextQuestion(InterviewSession session,
                                                          String previousQuestion,
                                                          String previousAnswer,
                                                          boolean shouldFollowUp,
                                                          String memoryContext) {
        String systemPrompt = InterviewPrompts.questionGeneratorSystemPrompt(
                session.getRole(), session.getCompanyType(), session.getExperienceLevel());

        String instruction = shouldFollowUp
                ? "The candidate's last answer was vague or incomplete. Ask a short follow-up that digs into it before moving on."
                : "The candidate answered the last question reasonably well. Move on to a new topic - don't follow up on the same thing.";

        String memoryBlock = (memoryContext != null && !memoryContext.isBlank()) ? memoryContext : "";

        String userPrompt = """
                Previous question: %s
                Candidate's answer: %s

                %s%s
                """.formatted(previousQuestion, previousAnswer, instruction, memoryBlock);

        return parse(groqChatClient.completeJson(systemPrompt, userPrompt));
    }

    private QuestionGenerationResult parse(String json) {
        try {
            return objectMapper.readValue(json, QuestionGenerationResult.class);
        } catch (Exception e) {
            log.warn("Failed to parse question generator response, falling back. Raw: {}", json, e);
            QuestionGenerationResult fallback = new QuestionGenerationResult();
            fallback.setQuestion("Tell me about a project you're proud of and why.");
            fallback.setQuestionType("behavioral");
            return fallback;
        }
    }
}
