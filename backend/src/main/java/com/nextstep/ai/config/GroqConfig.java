package com.nextstep.ai.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.web.reactive.function.client.WebClient;

@Configuration
public class GroqConfig {

    @Bean
    public WebClient groqWebClient(
            @Value("${groq.api.base-url}") String baseUrl,
            @Value("${groq.api.key}") String apiKey) {
        return WebClient.builder()
                .baseUrl(baseUrl)
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, "application/json")
                .build();
    }

    /**
     * Phase 5 — WebClient for ChromaDB REST API.
     * ChromaDB's built-in embedding function (all-MiniLM-L6-v2) handles
     * vectorisation internally, so we just send raw text strings.
     */
    @Bean
    public WebClient chromaWebClient(
            @Value("${chroma.base-url}") String chromaBaseUrl) {
        return WebClient.builder()
                .baseUrl(chromaBaseUrl)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, "application/json")
                .codecs(configurer -> configurer
                        .defaultCodecs()
                        .maxInMemorySize(2 * 1024 * 1024))
                .build();
    }
}
