package com.nextstep.ai.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.nextstep.ai.dto.AssistantDtos.ChatMessage;
import com.nextstep.ai.dto.AssistantDtos.ChatRequest;
import com.nextstep.ai.security.JwtUtil;
import com.nextstep.ai.service.agent.AssistantAgent;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.util.ArrayList;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AssistantController.class)
public class AssistantControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private AssistantAgent assistantAgent;

    @MockBean
    private JwtUtil jwtUtil;

    @MockBean
    private UserDetailsService userDetailsService;

    @Test
    @WithMockUser
    public void testChatEndpointSuccess() throws Exception {
        // Arrange
        ChatRequest request = new ChatRequest();
        request.setHistory(new ArrayList<>());
        request.setMessage("Hello assistant");

        Mockito.when(assistantAgent.reply(any(), eq("Hello assistant")))
               .thenReturn("Hi, I am NextStep AI helper.");

        // Act & Assert
        mockMvc.perform(post("/api/assistant/chat")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reply").value("Hi, I am NextStep AI helper."));
    }

    @Test
    public void testChatEndpointUnauthorizedWithoutUser() throws Exception {
        // Arrange
        ChatRequest request = new ChatRequest();
        request.setHistory(new ArrayList<>());
        request.setMessage("Hello assistant");

        // Act & Assert (Should return 401 Unauthorized because security is enabled)
        mockMvc.perform(post("/api/assistant/chat")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized());
    }
}
