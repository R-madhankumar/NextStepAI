package com.nextstep.ai.service.agent;

import com.nextstep.ai.dto.*;
import com.nextstep.ai.model.InterviewExchange;
import com.nextstep.ai.model.InterviewSession;
import com.nextstep.ai.model.InterviewSessionSummary;
import com.nextstep.ai.model.InterviewStatus;
import com.nextstep.ai.repository.InterviewExchangeRepository;
import com.nextstep.ai.repository.InterviewSessionRepository;
import com.nextstep.ai.repository.InterviewSessionSummaryRepository;
import com.nextstep.ai.service.ChromaService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * Orchestrates Agent 3 end-to-end for a single interview session:
 * start -> generate question -> (client answers) -> evaluate -> decide
 * whether to follow up or move on -> generate next question -> ... ->
 * session complete + summary.
 *
 * This is the class InterviewWebSocketController talks to; it doesn't know
 * anything about STOMP itself.
 *
 * Phase 5 additions:
 *  - Each completed Q&A exchange is stored in ChromaDB (interview_memory)
 *    after evaluation, embedded as "Q: ... A: ..." text.
 *  - Before generating the next question, ChromaDB is queried for session
 *    exchanges semantically close to the latest answer, giving the question
 *    generator context without stuffing the full transcript into every prompt.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class InterviewCoachAgent {

    private final QuestionGeneratorService questionGeneratorService;
    private final ResponseEvaluatorService responseEvaluatorService;
    private final SessionSummaryService sessionSummaryService;

    private final InterviewSessionRepository sessionRepository;
    private final InterviewExchangeRepository exchangeRepository;
    private final InterviewSessionSummaryRepository summaryRepository;

    private final ChromaService chromaService;

    @Value("${interview.max-questions-per-session:6}")
    private int maxQuestionsPerSession;

    @Value("${chroma.collections.interview-memory}")
    private String interviewMemoryCollection;

    /** Starts a brand-new session and returns the first question to push to the client. */
    public QuestionMessage startSession(String sessionId, StartInterviewRequest request) {
        InterviewSession session = InterviewSession.builder()
                .id(sessionId)
                .userId(request.getUserId())
                .role(request.getRole())
                .experienceLevel(request.getExperienceLevel())
                .companyType(request.getCompanyType())
                .status(InterviewStatus.IN_PROGRESS)
                .questionsAsked(0)
                .startedAt(Instant.now())
                .build();
        sessionRepository.save(session);

        QuestionGenerationResult firstQuestion = questionGeneratorService.generateOpeningQuestion(session);
        recordPendingQuestion(session, firstQuestion);
        return toQuestionMessage(firstQuestion);
    }

    /**
     * Handles a submitted answer: evaluates it, persists the exchange,
     * stores it in ChromaDB memory, and either returns a follow-up/next
     * question or signals the session is done.
     */
    public InterviewTurnResult submitAnswer(String sessionId, String answerText) {
        InterviewSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new IllegalArgumentException("Unknown interview session: " + sessionId));

        InterviewExchange pending = latestPendingExchange(sessionId);
        EvaluationResult evaluation = responseEvaluatorService.evaluate(session, pending.getQuestionText(), answerText);

        pending.setAnswerText(answerText);
        pending.setScore(evaluation.getScore());
        pending.setWhatWasGood(evaluation.getWhatWasGood());
        pending.setOneThingToImprove(evaluation.getOneThingToImprove());
        pending.setEncouragement(evaluation.getEncouragement());
        pending.setShouldFollowUp(evaluation.isShouldFollowUp());
        exchangeRepository.save(pending);

        // Phase 5 — store this exchange as a vector in interview memory
        storeExchangeInMemory(sessionId, session.getQuestionsAsked(),
                pending.getQuestionText(), answerText, evaluation.getScore());

        FeedbackMessage feedback = FeedbackMessage.builder()
                .score(evaluation.getScore())
                .whatWasGood(evaluation.getWhatWasGood())
                .oneThingToImprove(evaluation.getOneThingToImprove())
                .encouragement(evaluation.getEncouragement())
                .tip(evaluation.getWhatWasGood() + " " + evaluation.getOneThingToImprove())
                .build();

        boolean sessionShouldEnd = session.getQuestionsAsked() >= maxQuestionsPerSession;

        if (sessionShouldEnd) {
            session.setStatus(InterviewStatus.COMPLETE);
            session.setCompletedAt(Instant.now());
            sessionRepository.save(session);
            List<InterviewExchange> exchanges = exchangeRepository.findBySessionIdOrderByTimestampAsc(sessionId);
            SummaryResult summary = sessionSummaryService.summarize(session, exchanges);
            summaryRepository.save(InterviewSessionSummary.builder()
                    .sessionId(sessionId)
                    .overallScore(summary.getOverallScore())
                    .topStrength(summary.getTopStrength())
                    .topAreaToWorkOn(summary.getTopAreaToWorkOn())
                    .nextStepSuggestion(summary.getNextStepSuggestion())
                    .build());
            return InterviewTurnResult.complete(feedback, SessionCompleteMessage.builder().summary(summary).build());
        }

        // Phase 5 — retrieve relevant past exchanges to inform next question
        String memoryContext = retrieveMemoryContext(sessionId, answerText);

        QuestionGenerationResult next = questionGeneratorService.generateNextQuestion(
                session, pending.getQuestionText(), answerText,
                evaluation.isShouldFollowUp(), memoryContext);
        recordPendingQuestion(session, next);
        return InterviewTurnResult.continued(feedback, toQuestionMessage(next));
    }

    // -----------------------------------------------------------------------
    // ChromaDB memory helpers
    // -----------------------------------------------------------------------

    /** Stores "Q: ... A: ..." as a vector scoped to this session. */
    private void storeExchangeInMemory(String sessionId, int questionNumber,
                                        String question, String answer, Integer score) {
        String docId = sessionId + "_q" + questionNumber;
        String text  = "Q: " + question + "\nA: " + answer;
        Map<String, String> metadata = Map.of(
                "sessionId",      sessionId,
                "questionNumber", String.valueOf(questionNumber),
                "score",          score != null ? String.valueOf(score) : "0"
        );
        chromaService.embedAndStore(interviewMemoryCollection, docId, text, metadata);
    }

    /**
     * Returns the top-3 past exchanges in this session semantically similar to
     * the latest answer, as a formatted string for the prompt. Returns "" if
     * nothing is relevant yet or Chroma is unavailable.
     */
    private String retrieveMemoryContext(String sessionId, String latestAnswer) {
        List<ChromaService.ChromaResult> memories =
                chromaService.querySimilar(interviewMemoryCollection, latestAnswer, 3);

        List<ChromaService.ChromaResult> sessionMemories = memories.stream()
                .filter(r -> sessionId.equals(r.meta("sessionId", "")))
                .collect(Collectors.toList());

        if (sessionMemories.isEmpty()) return "";

        String pastExchanges = sessionMemories.stream()
                .map(ChromaService.ChromaResult::document)
                .collect(Collectors.joining("\n---\n"));

        return "\n\nRELEVANT PAST EXCHANGES FROM THIS SESSION:\n" + pastExchanges
                + "\n(Avoid repeating covered ground; ask deeper follow-ups instead.)";
    }

    // -----------------------------------------------------------------------
    // Private helpers
    // -----------------------------------------------------------------------

    private void recordPendingQuestion(InterviewSession session, QuestionGenerationResult question) {
        session.setQuestionsAsked(session.getQuestionsAsked() + 1);
        sessionRepository.save(session);
        exchangeRepository.save(InterviewExchange.builder()
                .sessionId(session.getId())
                .questionText(question.getQuestion())
                .questionType(question.getQuestionType())
                .timestamp(Instant.now())
                .build());
    }

    private InterviewExchange latestPendingExchange(String sessionId) {
        List<InterviewExchange> exchanges = exchangeRepository.findBySessionIdOrderByTimestampAsc(sessionId);
        return exchanges.stream()
                .reduce((first, second) -> second)
                .orElseThrow(() -> new IllegalStateException("No question found for session " + sessionId));
    }

    private QuestionMessage toQuestionMessage(QuestionGenerationResult result) {
        return QuestionMessage.builder()
                .text(result.getQuestion())
                .questionType(result.getQuestionType())
                .build();
    }

    public record InterviewTurnResult(FeedbackMessage feedback,
                                       Optional<QuestionMessage> nextQuestion,
                                       Optional<SessionCompleteMessage> sessionComplete) {

        public static InterviewTurnResult continued(FeedbackMessage feedback, QuestionMessage nextQuestion) {
            return new InterviewTurnResult(feedback, Optional.of(nextQuestion), Optional.empty());
        }

        public static InterviewTurnResult complete(FeedbackMessage feedback, SessionCompleteMessage sessionComplete) {
            return new InterviewTurnResult(feedback, Optional.empty(), Optional.of(sessionComplete));
        }
    }
}
