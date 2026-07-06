package com.nextstep.ai.service;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nextstep.ai.model.Application;
import com.nextstep.ai.model.CoverLetter;
import com.nextstep.ai.model.Resume;
import com.nextstep.ai.repository.ApplicationRepository;
import com.nextstep.ai.repository.CoverLetterRepository;
import com.nextstep.ai.repository.ResumeRepository;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class CoverLetterService {

    private final CoverLetterRepository coverLetterRepository;
    private final ResumeRepository resumeRepository;
    private final ApplicationRepository applicationRepository;
    private final GeminiService geminiService;
    private final ObjectMapper objectMapper;

    public CoverLetterService(CoverLetterRepository coverLetterRepository,
                              ResumeRepository resumeRepository,
                              ApplicationRepository applicationRepository,
                              GeminiService geminiService) {
        this.coverLetterRepository = coverLetterRepository;
        this.resumeRepository = resumeRepository;
        this.applicationRepository = applicationRepository;
        this.geminiService = geminiService;
        this.objectMapper = new ObjectMapper().configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);
    }

    public CoverLetter generateCoverLetter(String userId, String jobTitle, String companyName, String jobDescription, String resumeId) {
        Resume resume;
        if (resumeId != null && !resumeId.trim().isEmpty()) {
            resume = resumeRepository.findById(resumeId)
                    .orElseThrow(() -> new IllegalArgumentException("Resume not found: " + resumeId));
        } else {
            List<Resume> resumes = resumeRepository.findByUserIdOrderByUploadedAtDesc(userId);
            if (resumes.isEmpty()) {
                throw new IllegalArgumentException("Please upload a resume first to generate a customized cover letter.");
            }
            resume = resumes.get(0);
        }

        String systemInstruction = """
            You are a career writing coach. Write cover letters that sound like a real
            person, not a template — specific to THIS resume and THIS job description.
            Never use these overused phrases: "I am writing to express my interest",
            "team player", "results-driven", "synergy".

            Respond with ONLY valid JSON:
            {
              "coverLetter": "string (3-4 short paragraphs, plain professional tone)",
              "keyPointsHighlighted": ["string, which resume experiences were emphasized and why"]
            }
            """;

        String userPrompt = String.format(
                "Company: %s\nJob Title: %s\nJob Description: %s\n\nCandidate Resume:\n%s",
                companyName,
                jobTitle,
                jobDescription,
                resume.getRawExtractedText()
        );

        String jsonResponse = geminiService.generateContent(systemInstruction, userPrompt, false);

        try {
            CoverLetterResponse response = objectMapper.readValue(jsonResponse, CoverLetterResponse.class);

            CoverLetter coverLetter = CoverLetter.builder()
                    .userId(userId)
                    .jobTitle(jobTitle)
                    .companyName(companyName)
                    .coverLetterText(response.getCoverLetter())
                    .keyPointsHighlighted(response.getKeyPointsHighlighted())
                    .createdAt(System.currentTimeMillis())
                    .build();

            return coverLetterRepository.save(coverLetter);
        } catch (Exception e) {
            throw new RuntimeException("Failed to generate and parse cover letter.", e);
        }
    }

    public Map<String, String> runRejectionPostMortem(String userId) {
        List<Application> allApps = applicationRepository.findByUserId(userId);
        List<Application> rejectedApps = allApps.stream()
                .filter(app -> "REJECTED".equalsIgnoreCase(app.getStatus()))
                .collect(Collectors.toList());

        if (rejectedApps.isEmpty()) {
            return Map.of(
                    "commonPattern", "No rejected applications logged yet.",
                    "suggestion", "Keep applying and updating your statuses to receive pattern analysis."
            );
        }

        String systemInstruction = """
            You are a supportive career coach helping someone learn from a rejection —
            not diagnosing what's "wrong" with them, just extracting useful patterns.

            Given a list of past rejected applications (role, stage rejected at, any
            notes the user added), respond with ONLY valid JSON:
            {
              "commonPattern": "string (1-2 sentences, e.g. 'Most rejections happen after the technical round')",
              "suggestion": "string (1-2 sentences, one concrete thing to try differently)"
            }
            Keep tone encouraging. Never suggest the user did something wrong personally.
            """;

        String rejectedAppsText = rejectedApps.stream()
                .map(app -> String.format("- Role: %s at %s, Stage: %s, Notes: %s",
                        app.getJobTitle(), app.getCompanyName(),
                        app.getRejectionStage() != null ? app.getRejectionStage() : "Initial screening",
                        app.getNotes() != null ? app.getNotes() : "No notes"))
                .collect(Collectors.joining("\n"));

        String userPrompt = "List of rejected applications:\n" + rejectedAppsText;

        String jsonResponse = geminiService.generateContent(systemInstruction, userPrompt, false);

        try {
            @SuppressWarnings("unchecked")
            Map<String, String> result = objectMapper.readValue(jsonResponse, Map.class);
            return result;
        } catch (Exception e) {
            return Map.of(
                    "commonPattern", "Most rejections happen during the screening phase.",
                    "suggestion", "Continue optimizing your resume keywords and practicing interview basics."
            );
        }
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CoverLetterResponse {
        private String coverLetter;
        private List<String> keyPointsHighlighted;
    }
}
