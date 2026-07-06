package com.nextstep.ai.service;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nextstep.ai.model.LearningRoadmap;
import com.nextstep.ai.model.Resume;
import com.nextstep.ai.model.SkillGapReport;
import com.nextstep.ai.repository.LearningRoadmapRepository;
import com.nextstep.ai.repository.ResumeRepository;
import com.nextstep.ai.repository.SkillGapReportRepository;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
@Service
public class RoadmapService {

    private final LearningRoadmapRepository roadmapRepository;
    private final ResumeRepository resumeRepository;
    private final SkillGapReportRepository skillGapReportRepository;
    private final GeminiService geminiService;
    private final ObjectMapper objectMapper;

    public RoadmapService(LearningRoadmapRepository roadmapRepository,
                          ResumeRepository resumeRepository,
                          SkillGapReportRepository skillGapReportRepository,
                          GeminiService geminiService) {
        this.roadmapRepository = roadmapRepository;
        this.resumeRepository = resumeRepository;
        this.skillGapReportRepository = skillGapReportRepository;
        this.geminiService = geminiService;
        this.objectMapper = new ObjectMapper()
                .configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);
    }

    public LearningRoadmap generateRoadmap(String userId, int hoursPerWeek) {
        // ── Precondition guards (return 400, not 500) ──────────────────────
        List<Resume> resumes = resumeRepository.findByUserIdOrderByUploadedAtDesc(userId);
        if (resumes.isEmpty()) {
            throw new IllegalArgumentException(
                    "Please upload a resume and run the Skill Gap analysis first — " +
                    "the Roadmap Agent uses your skill gaps to build the plan.");
        }

        Resume latestResume = resumes.get(0);
        SkillGapReport skillGapReport = skillGapReportRepository
                .findByResumeId(latestResume.getId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Skill Gap analysis not found for your latest resume. " +
                        "Run Resume Analyst → Step 2 first."));

        // ── Build prompt ───────────────────────────────────────────────────
        String skillGapsText = skillGapReport.getSkillGaps().stream()
                .map(gap -> String.format("- %s (priority: %s) — %s",
                        gap.getSkill(), gap.getPriority(), gap.getWhyItMatters()))
                .collect(Collectors.joining("\n"));

        String systemInstruction = """
            You are a practical learning coach. Build a phased, week-by-week study
            roadmap based on the candidate's skill gaps and available hours per week.
            Be concise — short sentences, plain language, no jargon, no padding.
            Respond with ONLY valid JSON — no markdown, no preamble:
            {
              "totalDurationWeeks": number,
              "phases": [
                {
                  "phaseName": "string",
                  "weeks": "string (e.g. Weeks 1-3)",
                  "focusSkills": ["string"],
                  "milestones": ["string — one concrete, checkable deliverable"],
                  "resources": [{"title":"string","platform":"string","type":"course|tutorial|project"}]
                }
              ],
              "successMetrics": ["string — measurable, not vague"]
            }
            Rules: phases ordered foundational-first. Each phase 2-5 weeks.
            Milestones must name a real deliverable (built project, passed quiz,
            completed course), never "improve at X".
            """;

        String userPrompt = String.format(
                "Hours available per week: %d\n\nSkill gaps to cover:\n%s",
                hoursPerWeek, skillGapsText);

        // ── Call Gemini ────────────────────────────────────────────────────
        String rawJson = geminiService.generateContent(systemInstruction, userPrompt, false);
        log.debug("Roadmap raw LLM response: {}", rawJson);

        // ── Parse with fallback — never throw a 500 ───────────────────────
        RoadmapResponse response = null;
        boolean usedFallback = false;

        try {
            response = objectMapper.readValue(rawJson, RoadmapResponse.class);
            // Validate non-empty phases — LLM sometimes returns an empty array
            if (response.getPhases() == null || response.getPhases().isEmpty()) {
                throw new IllegalStateException("LLM returned empty phases array");
            }
        } catch (Exception parseEx) {
            log.error("Roadmap JSON parse failed. Raw LLM response was: {}", rawJson, parseEx);
            response = buildFallback(hoursPerWeek, skillGapsText);
            usedFallback = true;
        }

        LearningRoadmap roadmap = LearningRoadmap.builder()
                .userId(userId)
                .hoursPerWeek(hoursPerWeek)
                .totalDurationWeeks(response.getTotalDurationWeeks())
                .phases(response.getPhases())
                .successMetrics(response.getSuccessMetrics())
                .generatedByFallback(usedFallback)
                .createdAt(System.currentTimeMillis())
                .build();

        return roadmapRepository.save(roadmap);
    }

    public Optional<LearningRoadmap> getCurrentRoadmap(String userId) {
        return roadmapRepository.findFirstByUserIdOrderByCreatedAtDesc(userId);
    }

    // ── Fallback plan when Gemini returns unparseable JSON ────────────────
    private RoadmapResponse buildFallback(int hoursPerWeek, String skillGapsText) {
        int weeks = Math.max(4, Math.min(12, 60 / Math.max(1, hoursPerWeek)));

        LearningRoadmap.RoadmapPhase phase1 = LearningRoadmap.RoadmapPhase.builder()
                .phaseName("Phase 1: Core Foundations")
                .weeks("Weeks 1-" + (weeks / 2))
                .focusSkills(List.of("Priority skills from your skill gap report"))
                .milestones(List.of("Complete one beginner course on your top-priority skill"))
                .resources(List.of(
                        LearningRoadmap.RoadmapResource.builder()
                                .title("Search for your skill on Coursera or YouTube")
                                .platform("Coursera / YouTube")
                                .type("course")
                                .build()))
                .build();

        LearningRoadmap.RoadmapPhase phase2 = LearningRoadmap.RoadmapPhase.builder()
                .phaseName("Phase 2: Applied Practice")
                .weeks("Weeks " + (weeks / 2 + 1) + "-" + weeks)
                .focusSkills(List.of("Apply skills in a project"))
                .milestones(List.of("Build and deploy a small project demonstrating the learned skills"))
                .resources(List.of(
                        LearningRoadmap.RoadmapResource.builder()
                                .title("Rebuild your plan with the Roadmap Agent once skill gaps are confirmed")
                                .platform("NextStep AI")
                                .type("project")
                                .build()))
                .build();

        RoadmapResponse fallback = new RoadmapResponse();
        fallback.setTotalDurationWeeks(weeks);
        fallback.setPhases(List.of(phase1, phase2));
        fallback.setSuccessMetrics(List.of(
                "Complete at least one course per phase",
                "Build a working project using each learned skill"));
        return fallback;
    }

    // ── Inner DTOs ─────────────────────────────────────────────────────────
    @Data @NoArgsConstructor @AllArgsConstructor
    public static class RoadmapResponse {
        private int totalDurationWeeks;
        private List<LearningRoadmap.RoadmapPhase> phases;
        private List<String> successMetrics;
    }
}
