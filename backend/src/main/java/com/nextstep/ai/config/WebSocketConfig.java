package com.nextstep.ai.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

/**
 * Registers the STOMP endpoint used by Agent 3 (Interview Coach).
 *
 * Clients connect to ws://<host>/ws/interview (SockJS fallback included),
 * subscribe to /topic/interview/{sessionId} to receive QUESTION / FEEDBACK /
 * SESSION_COMPLETE messages, and send answers to
 * /app/interview/{sessionId}/answer.
 *
 * Using STOMP's pub/sub topics means anyone else who subscribes to the same
 * /topic/interview/{sessionId} destination (e.g. a future "watch mode") just
 * works, with no extra plumbing.
 */
@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        // Messages the server pushes to clients go out under /topic/**
        registry.enableSimpleBroker("/topic");
        // Messages the client sends to the server are routed under /app/**
        registry.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws/interview")
                .setAllowedOriginPatterns("*")
                .withSockJS();

        // Also expose a raw (non-SockJS) endpoint for native WebSocket clients / testing tools.
        registry.addEndpoint("/ws/interview")
                .setAllowedOriginPatterns("*");
    }
}
