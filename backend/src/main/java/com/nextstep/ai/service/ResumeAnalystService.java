package com.nextstep.ai.service;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nextstep.ai.model.*;
import com.nextstep.ai.repository.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ResumeAnalystService {

    private final ResumeRepository resumeRepository;
    private final AtsReportRepository atsReportRepository;
    private final SkillGapReportRepository skillGapReportRepository;
    private final ResumeInterviewQuestionSetRepository questionSetRepository;
    private final ResumeParserService parserService;
    private final GeminiService geminiService;
    private final ChromaService chromaService;
    private final ObjectMapper objectMapper;

    @Value("${chroma.collections.learning-resources}")
    private String learningResourcesCollection;

    public ResumeAnalystService(ResumeRepository resumeRepository,
                                AtsReportRepository atsReportRepository,
                                SkillGapReportRepository skillGapReportRepository,
                                ResumeInterviewQuestionSetRepository questionSetRepository,
                                ResumeParserService parserService,
                                GeminiService geminiService,
                                ChromaService chromaService) {
        this.resumeRepository = resumeRepository;
        this.atsReportRepository = atsReportRepository;
        this.skillGapReportRepository = skillGapReportRepository;
        this.questionSetRepository = questionSetRepository;
        this.parserService = parserService;
        this.geminiService = geminiService;
        this.chromaService = chromaService;
        this.objectMapper = new ObjectMapper().configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);
    }

    public Resume uploadAndParse(String userId, MultipartFile file, String ignoredTargetRole) throws IOException {
        String text = parserService.extractText(file);

        // Auto-detect the target role from resume content using AI — no user input needed.
        // This means the user just uploads a file and the system figures out what role
        // they are a candidate for, which is used for ATS + skill gap analysis downstream.
        String detectedRole = detectRoleFromResume(text);

        Resume resume = Resume.builder()
                .userId(userId)
                .fileName(file.getOriginalFilename())
                .rawExtractedText(text)
                .targetRole(detectedRole)
                .uploadedAt(System.currentTimeMillis())
                .build();
        return resumeRepository.save(resume);
    }

    /**
     * Asks Gemini to read the resume and determine the most likely target job role.
     * Falls back to a sensible default if parsing fails.
     */
    private String detectRoleFromResume(String resumeText) {
        try {
            String systemPrompt = """
                You are a recruiter. Read the resume below and determine the single most
                appropriate job title this candidate is targeting or best suited for,
                based on their education, skills, and experience.
                Respond with ONLY valid JSON — no explanation, no markdown:
                {"targetRole": "string — specific job title, e.g. 'Backend Software Engineer'"}
                """;
            String userPrompt = "Resume:\n" + resumeText.substring(0, Math.min(3000, resumeText.length()));
            String response = geminiService.generateContent(systemPrompt, userPrompt, false);
            com.fasterxml.jackson.databind.JsonNode node = objectMapper.readTree(response);
            String role = node.path("targetRole").asText("").trim();
            return role.isBlank() ? "Software Engineer" : role;
        } catch (Exception e) {
            return "Software Engineer";
        }
    }

    public AtsReport runAtsScan(String resumeId) {
        Resume resume = resumeRepository.findById(resumeId)
                .orElseThrow(() -> new IllegalArgumentException("Resume not found: " + resumeId));

        // ATS scanning is keyword/structure-based — ChromaDB doesn't add value here.
        // The prompt explicitly instructs the LLM to compute the score from three
        // weighted factors so the number actually reflects this specific resume
        // against this specific target role, not a generic placeholder.
        String systemInstruction = """
            You are an expert ATS (Applicant Tracking System) simulator. Your job is to
            score this specific resume against the stated target role using ONLY the
            content provided — never return a generic or cached score.

            SCORING METHOD (must follow exactly):
            Compute atsScore (0-100) as a weighted sum of three factors:

              Factor 1 — Keyword Match Density (weight: 50%)
                Count how many of the target role's essential keywords appear in the resume.
                Essential keywords = job title words, required tech stack, frameworks,
                methodologies, certifications typically required for this role.
                Score = (matched / total_expected) × 50, capped at 50.

              Factor 2 — Formatting & Parseability (weight: 30%)
                Check for: standard section headings (Summary/Objective, Experience,
                Skills, Education), single-column layout, no tables/text boxes, no
                headers/footers with contact info, no graphics/images.
                Each issue found deducts points from the 30-point pool.

              Factor 3 — Human Readability (weight: 20%)
                Check: bullet points starting with action verbs, measurable achievements
                (numbers/percentages), appropriate length (1-2 pages), clear job titles
                with company names and dates, no unexplained employment gaps.
                Score out of 20 based on how many of these are present.

            The final atsScore MUST vary meaningfully — a strong match resume should
            score 75-95, a weak match should score 30-55, a mismatched role should
            score 20-45. Do NOT return a score near 82 unless the resume genuinely
            earns it on all three factors.

            Respond with ONLY valid JSON — no markdown, no preamble:
            {
              "atsScore": number (0-100, computed as described above),
              "formattingIssues": ["string — specific formatting problem found"],
              "keywordMatch": {
                "matchedKeywords": ["string — keyword found in resume"],
                "missingKeywords": ["string — expected keyword absent from resume"]
              },
              "strengths": ["string — specific strength with evidence from the resume"],
              "weaknesses": ["string — specific weakness with evidence from the resume"],
              "sectionFeedback": {
                "summary": "string — specific advice referencing actual resume content",
                "experience": "string — specific advice referencing actual resume content",
                "skills": "string — specific advice referencing actual resume content",
                "education": "string — specific advice referencing actual resume content"
              }
            }
            Every field must reference specific content from THIS resume — never generic advice.
            """;

        String userPrompt = String.format(
                "Target Job Role: %s\n\nResume Text:\n%s",
                resume.getTargetRole(),
                resume.getRawExtractedText()
        );

        String jsonResponse = geminiService.generateContent(systemInstruction, userPrompt, false);
        try {
            AtsResponseWrapper wrapper = objectMapper.readValue(jsonResponse, AtsResponseWrapper.class);
            AtsReport report = AtsReport.builder()
                    .resumeId(resumeId)
                    .atsScore(wrapper.getAtsScore())
                    .formattingIssues(wrapper.getFormattingIssues())
                    .matchedKeywords(wrapper.getKeywordMatch() != null ? wrapper.getKeywordMatch().getMatchedKeywords() : Collections.emptyList())
                    .missingKeywords(wrapper.getKeywordMatch() != null ? wrapper.getKeywordMatch().getMissingKeywords() : Collections.emptyList())
                    .strengths(wrapper.getStrengths())
                    .weaknesses(wrapper.getWeaknesses())
                    .sectionFeedback(wrapper.getSectionFeedback())
                    .createdAt(System.currentTimeMillis())
                    .build();
            return atsReportRepository.save(report);
        } catch (Exception e) {
            throw new RuntimeException("Failed to generate and parse ATS report: " + e.getMessage(), e);
        }
    }

    public SkillGapReport runSkillGapAnalysis(String resumeId) {
        Resume resume = resumeRepository.findById(resumeId)
                .orElseThrow(() -> new IllegalArgumentException("Resume not found: " + resumeId));

        // Phase 5 — retrieve semantically relevant learning resources from ChromaDB.
        // Query by target role so we surface resources matched to that role's
        // skill requirements, not just exact keywords in the resume text.
        String chromaQuery = "Skills and courses for: " + resume.getTargetRole();
        List<ChromaService.ChromaResult> relevantResources =
                chromaService.querySimilar(learningResourcesCollection, chromaQuery, 10);
        String retrievedResourcesContext = buildResourcesContext(relevantResources);

        String systemInstruction = """
            You are a career development coach who recommends REAL, SPECIFIC learning
            resources - never vague suggestions like "learn more about X."
            Given the candidate's current skills (extracted from their resume) and a
            target job role, respond with ONLY valid JSON matching this schema:
            {
              "currentSkills": ["string"],
              "requiredSkillsForRole": ["string"],
              "skillGaps": [
                {
                  "skill": "string",
                  "whyItMatters": "string (1 sentence, tied to the target role)",
                  "priority": "high | medium | low",
                  "recommendedResources": [
                    {"title": "string", "platform": "Coursera | YouTube | LinkedIn Learning | freeCodeCamp | Official Docs", "type": "course | tutorial | project | certification"}
                  ],
                  "estimatedTimeToLearn": "string"
                }
              ]
            }
            Order skillGaps by priority (high first). Limit to the 5 most important gaps.
            """ + (retrievedResourcesContext.isBlank() ? "" : """
            PREFER items from the RETRIEVED RESOURCE CATALOG in the user message —
            these are pre-matched to the target role. Use their exact titles and platforms.
            """);

        String userPrompt = String.format(
                "Target Job Role: %s\n\nResume Text:\n%s%s",
                resume.getTargetRole(),
                resume.getRawExtractedText(),
                retrievedResourcesContext
        );

        String jsonResponse = geminiService.generateContent(systemInstruction, userPrompt, false);
        try {
            SkillGapReport report = objectMapper.readValue(jsonResponse, SkillGapReport.class);
            report.setResumeId(resumeId);
            report.setCreatedAt(System.currentTimeMillis());
            return skillGapReportRepository.save(report);
        } catch (Exception e) {
            throw new RuntimeException("Failed to generate and parse Skill Gap report.", e);
        }
    }

    public ResumeInterviewQuestionSet generateInterviewQuestions(String resumeId) {
        Resume resume = resumeRepository.findById(resumeId)
                .orElseThrow(() -> new IllegalArgumentException("Resume not found: " + resumeId));

        String systemInstruction = """
            You are a senior hiring manager who has deeply read this candidate's resume.
            Your task: generate real, resume-specific interview questions — the kind that
            actually come up in interviews for this exact background.

            CRITICAL RULES:
            1. Every question MUST reference something SPECIFIC from THIS resume:
               a named project, a specific technology the candidate listed, an achievement
               they claimed, a company they worked at, a course they took, or a gap/vague
               claim that needs probing. Generic questions like "Tell me about yourself"
               or "Where do you see yourself in 5 years" are FORBIDDEN.
            2. Questions should reflect what REAL interviewers ask for this exact role and
               experience level — think of the most commonly asked technical/behavioural
               questions for candidates with exactly this background, not textbook questions.
            3. Group by THREE difficulty levels: easy (warm-up), medium (standard), hard
               (deep-dive, edge cases, design decisions).
            4. Each "basedOn" field must quote or paraphrase the EXACT resume line or
               section that triggered the question.

            Respond with ONLY valid JSON — no markdown, no preamble:
            {
              "easy": [
                {
                  "question": "string — directly tied to a specific resume item",
                  "basedOn": "string — exact quote or section from resume",
                  "type": "technical | behavioral | clarifying | red-flag-probe",
                  "whatAGoodAnswerIncludes": "string — what an interviewer wants to hear"
                }
              ],
              "medium": [ ...same shape... ],
              "hard":   [ ...same shape... ]
            }
            Generate 5-7 questions per level (15-21 total). Do NOT pad with generic
            questions — if you run out of resume-specific angles, use fewer questions
            rather than resorting to filler.
            """;

        String userPrompt = String.format(
                "Target Job Role: %s\n\nResume Text:\n%s",
                resume.getTargetRole(),
                resume.getRawExtractedText()
        );

        String jsonResponse = geminiService.generateContent(systemInstruction, userPrompt, true, 4096);
        try {
            // The response now has easy/medium/hard keys — we flatten into a single list
            // with a "difficulty" field added so the frontend can group them.
            // We use a raw JsonNode parse to handle the new shape.
            com.fasterxml.jackson.databind.JsonNode root = objectMapper.readTree(jsonResponse);

            List<ResumeInterviewQuestionSet.InterviewQuestion> allQuestions = new ArrayList<>();
            for (String level : List.of("easy", "medium", "hard")) {
                com.fasterxml.jackson.databind.JsonNode arr = root.path(level);
                if (arr.isArray()) {
                    for (com.fasterxml.jackson.databind.JsonNode node : arr) {
                        ResumeInterviewQuestionSet.InterviewQuestion q =
                                objectMapper.treeToValue(node, ResumeInterviewQuestionSet.InterviewQuestion.class);
                        q.setDifficulty(level);
                        allQuestions.add(q);
                    }
                }
            }

            // Fallback: if the model returned old flat format, try parsing it directly
            if (allQuestions.isEmpty()) {
                com.fasterxml.jackson.databind.JsonNode questionsArr = root.path("questions");
                if (questionsArr.isArray()) {
                    for (com.fasterxml.jackson.databind.JsonNode node : questionsArr) {
                        allQuestions.add(objectMapper.treeToValue(node,
                                ResumeInterviewQuestionSet.InterviewQuestion.class));
                    }
                }
            }

            ResumeInterviewQuestionSet questionSet = ResumeInterviewQuestionSet.builder()
                    .resumeId(resumeId)
                    .questions(allQuestions)
                    .createdAt(System.currentTimeMillis())
                    .build();
            return questionSetRepository.save(questionSet);
        } catch (Exception e) {
            throw new RuntimeException("Failed to generate and parse Resume Interview Questions: " + e.getMessage(), e);
        }
    }

    public Map<String, Object> getFullReport(String resumeId) {
        Resume resume = resumeRepository.findById(resumeId)
                .orElseThrow(() -> new IllegalArgumentException("Resume not found: " + resumeId));
        AtsReport atsReport = atsReportRepository.findByResumeId(resumeId).orElse(null);
        SkillGapReport skillGapReport = skillGapReportRepository.findByResumeId(resumeId).orElse(null);
        ResumeInterviewQuestionSet questionSet = questionSetRepository.findByResumeId(resumeId).orElse(null);
        Map<String, Object> fullReport = new HashMap<>();
        fullReport.put("resume", resume);
        fullReport.put("atsReport", atsReport);
        fullReport.put("skillGapReport", skillGapReport);
        fullReport.put("interviewQuestionSet", questionSet);
        return fullReport;
    }

    public List<Resume> getUserResumes(String userId) {
        return resumeRepository.findByUserIdOrderByUploadedAtDesc(userId);
    }

    // -----------------------------------------------------------------------
    // Helpers
    // -----------------------------------------------------------------------

    private String buildResourcesContext(List<ChromaService.ChromaResult> resources) {
        if (resources == null || resources.isEmpty()) return "";
        String list = resources.stream()
                .map(r -> String.format("- \"%s\" (%s, %s) — skill: %s",
                        r.meta("title", r.id()),
                        r.meta("platform", ""),
                        r.meta("type", ""),
                        r.meta("skill", "")))
                .collect(Collectors.joining("\n"));
        return "\n\nRETRIEVED RESOURCE CATALOG (semantically matched to target role):\n" + list + "\n";
    }

    // -----------------------------------------------------------------------
    // Inner classes for ATS deserializer
    // -----------------------------------------------------------------------

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    private static class AtsResponseWrapper {
        private int atsScore;
        private List<String> formattingIssues;
        private KeywordMatch keywordMatch;
        private List<String> strengths;
        private List<String> weaknesses;
        private AtsReport.SectionFeedback sectionFeedback;

        @Data
        @NoArgsConstructor
        @AllArgsConstructor
        public static class KeywordMatch {
            private List<String> matchedKeywords;
            private List<String> missingKeywords;
        }
    }
}
