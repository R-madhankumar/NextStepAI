package com.nextstep.ai.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/**
 * Client -> Server payload sent to /app/interview/{sessionId}/start
 */
@Data
public class StartInterviewRequest {

    @NotBlank
    private String role;

    @NotBlank
    private String experienceLevel;

    @NotBlank
    private String companyType;

    // Optional; if the frontend already has a logged-in user, pass it along.
    private String userId;
}
