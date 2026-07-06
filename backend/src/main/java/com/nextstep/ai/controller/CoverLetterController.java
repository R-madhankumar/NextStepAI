package com.nextstep.ai.controller;

import com.nextstep.ai.model.CoverLetter;
import com.nextstep.ai.model.User;
import com.nextstep.ai.service.CoverLetterService;
import com.nextstep.ai.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.Map;

@RestController
@RequestMapping("/api/cover-letter")
public class CoverLetterController {

    private final CoverLetterService coverLetterService;
    private final UserService userService;

    public CoverLetterController(CoverLetterService coverLetterService, UserService userService) {
        this.coverLetterService = coverLetterService;
        this.userService = userService;
    }

    @PostMapping("/generate")
    public ResponseEntity<?> generateCoverLetter(@RequestBody Map<String, String> requestBody, Principal principal) {
        User user = userService.findByEmail(principal.getName());
        if (user == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }

        String jobTitle = requestBody.get("jobTitle");
        String companyName = requestBody.get("companyName");
        String jobDescription = requestBody.get("jobDescription");
        String resumeId = requestBody.get("resumeId");

        if (jobTitle == null || jobTitle.trim().isEmpty() ||
            companyName == null || companyName.trim().isEmpty() ||
            jobDescription == null || jobDescription.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "jobTitle, companyName, and jobDescription are required."));
        }

        try {
            CoverLetter coverLetter = coverLetterService.generateCoverLetter(
                    user.getId(), jobTitle, companyName, jobDescription, resumeId
            );
            return ResponseEntity.ok(coverLetter);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
