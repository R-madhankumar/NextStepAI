package com.nextstep.ai.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Thin wrapper around the Groq chat completions endpoint
 * (OpenAI-compatible /chat/completions).
 *
 * Every Agent 3 prompt asks the model to respond with ONLY raw JSON, so this
 * client just returns the assistant message content as a String and lets the
 * calling service (QuestionGeneratorService / ResponseEvaluatorService /
 * InterviewCoachAgent) parse it into the right DTO.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class GroqChatClient {

    private final WebClient groqWebClient;
    private final ObjectMapper objectMapper;

    @Value("${groq.api.model}")
    private String model;

    @Value("${groq.api.question-timeout-ms:15000}")
    private long timeoutMs;

    /**
     * @param systemPrompt the system instructions (tone/format rules)
     * @param userPrompt   the current conversational context (role, last answer, etc.)
     * @return the raw text content of the model's reply, expected to be a JSON string
     */
    public String completeJson(String systemPrompt, String userPrompt) {
        Map<String, Object> requestBody = Map.of(
                "model", model,
                "temperature", 0.6,
                "response_format", Map.of("type", "json_object"),
                "messages", List.of(
                        Map.of("role", "system", "content", systemPrompt),
                        Map.of("role", "user", "content", userPrompt)
                )
        );

        JsonNode response = groqWebClient.post()
                .uri("/chat/completions")
                .bodyValue(requestBody)
                .retrieve()
                .bodyToMono(JsonNode.class)
                .timeout(Duration.ofMillis(timeoutMs))
                .block();

        if (response == null) {
            throw new IllegalStateException("Groq API returned an empty response");
        }

        JsonNode choices = response.path("choices");
        if (!choices.isArray() || choices.isEmpty()) {
            throw new IllegalStateException("Groq API response had no choices: " + response);
        }

        String content = choices.get(0).path("message").path("content").asText();
        log.debug("Groq raw content: {}", content);
        return stripCodeFences(content);
    }

    /**
     * Multi-turn chat for the floating assistant widget.
     * Uses plain text mode (no response_format JSON constraint) because the
     * assistant replies in natural prose, not structured JSON.
     *
     * @param systemPrompt the assistant persona / rules
     * @param history      full conversation so far as {role, content} maps
     * @param temperature  0.6 gives natural variance without going off-script
     * @return the assistant's plain-text reply
     */
    public String chat(String systemPrompt, List<Map<String, String>> history, double temperature) {
        List<Map<String, Object>> messages = new ArrayList<>();
        messages.add(Map.of("role", "system", "content", systemPrompt));
        history.forEach(m -> messages.add(Map.of("role", m.get("role"), "content", m.get("content"))));

        Map<String, Object> requestBody = Map.of(
                "model", model,
                "temperature", temperature,
                "messages", messages
        );

        JsonNode response = groqWebClient.post()
                .uri("/chat/completions")
                .bodyValue(requestBody)
                .retrieve()
                .bodyToMono(JsonNode.class)
                .timeout(Duration.ofMillis(timeoutMs))
                .block();

        if (response == null) {
            throw new IllegalStateException("Groq API returned an empty response");
        }

        JsonNode choices = response.path("choices");
        if (!choices.isArray() || choices.isEmpty()) {
            throw new IllegalStateException("Groq API response had no choices: " + response);
        }

        String content = choices.get(0).path("message").path("content").asText();
        log.debug("Groq assistant reply: {}", content);
        return content;
    }

    /**
     * Belt-and-braces: even though we ask for JSON only, strip any stray
     * ```json fences the model might still add.
     */
    private String stripCodeFences(String text) {
        if (text == null) {
            return "{}";
        }
        String trimmed = text.trim();
        if (trimmed.startsWith("```")) {
            trimmed = trimmed.replaceFirst("^```(json)?", "").trim();
            if (trimmed.endsWith("```")) {
                trimmed = trimmed.substring(0, trimmed.length() - 3).trim();
            }
        }
        return trimmed;
    }
}
