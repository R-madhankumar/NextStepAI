package com.nextstep.ai.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestTemplate;

import java.util.*;

/**
 * Wrapper around the Google Gemini REST API.
 *
 * Two models are used:
 *   gemini-1.5-flash  — fast, used for most responses (career recs, ATS, skill gap, etc.)
 *   gemini-1.5-pro    — deeper reasoning, used for resume interview questions
 *
 * If the API key is missing or the call fails, a structured fallback response
 * is returned so the app keeps working locally without a key.
 *
 * How to get a Gemini API key (free):
 *   1. Go to https://aistudio.google.com/app/apikey
 *   2. Click "Create API key"
 *   3. Copy the key (starts with "AIza...")
 *   4. Paste it into your .env as: GEMINI_API_KEY=AIzaXXXXXXXXXXXXXXXXXXXXXXXXXXXX
 *   5. Restart the backend
 */
@Slf4j
@Service
public class GeminiService {

    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${app.gemini.api-key:}")
    private String apiKey;

    @Value("${app.gemini.api-url}")
    private String apiUrl;

    @Value("${app.gemini.model-flash}")
    private String modelFlash;

    @Value("${app.gemini.model-pro}")
    private String modelPro;

    // -----------------------------------------------------------------------
    // Public API
    // -----------------------------------------------------------------------

    /**
     * Calls Gemini and returns the model's text response.
     *
     * @param systemInstruction  the role/behaviour instructions for the model
     * @param userPrompt         the actual request content
     * @param usePro             true = gemini-1.5-pro, false = gemini-1.5-flash
     * @return raw JSON string from the model, or a fallback JSON string
     */
    public String generateContent(String systemInstruction, String userPrompt, boolean usePro) {
        return generateContent(systemInstruction, userPrompt, usePro, 2048);
    }

    /**
     * Calls Gemini with an explicit token limit.
     * Use higher values (e.g. 4096) when the response needs to contain
     * multiple large JSON objects (like 8 career recommendations).
     */
    public String generateContent(String systemInstruction, String userPrompt,
                                   boolean usePro, int maxOutputTokens) {
        // Validate API key before attempting a network call
        if (!isKeyConfigured()) {
            log.warn("GEMINI_API_KEY is not set. Using fallback response. " +
                     "Get a free key at https://aistudio.google.com/app/apikey and add it to your .env file.");
            return getFallbackResponse(systemInstruction, userPrompt);
        }

        String model = usePro ? modelPro : modelFlash;
        String url   = apiUrl + "/" + model + ":generateContent?key=" + apiKey;

        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            Map<String, Object> requestBody = buildRequestBody(systemInstruction, userPrompt, maxOutputTokens);
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

            ResponseEntity<String> rawResponse = restTemplate.postForEntity(url, entity, String.class);

            if (rawResponse.getBody() == null || rawResponse.getBody().isBlank()) {
                throw new RuntimeException("Gemini returned an empty body");
            }

            JsonNode root = objectMapper.readTree(rawResponse.getBody());
            String content = extractText(root);
            log.debug("Gemini [{}] responded successfully ({} chars)", model, content.length());
            return content;

        } catch (HttpClientErrorException e) {
            // 400 Bad Request or 403 Forbidden usually means wrong/expired API key
            log.error("Gemini API client error ({}) — check your GEMINI_API_KEY in .env. Body: {}",
                    e.getStatusCode(), e.getResponseBodyAsString());
            return getFallbackResponse(systemInstruction, userPrompt);

        } catch (HttpServerErrorException e) {
            log.error("Gemini API server error ({}): {}", e.getStatusCode(), e.getResponseBodyAsString());
            return getFallbackResponse(systemInstruction, userPrompt);

        } catch (Exception e) {
            log.error("Gemini API call failed: {}", e.getMessage());
            return getFallbackResponse(systemInstruction, userPrompt);
        }
    }

    // -----------------------------------------------------------------------
    // Helpers
    // -----------------------------------------------------------------------

    private boolean isKeyConfigured() {
        return apiKey != null
                && !apiKey.isBlank()
                && !apiKey.equals("your_gemini_api_key_here")
                // Gemini API keys come in two formats:
                //   AIza...  — classic format
                //   AQ....   — newer Google AI Studio format
                && (apiKey.startsWith("AIza") || apiKey.startsWith("AQ."));
    }

    private Map<String, Object> buildRequestBody(String systemInstruction, String userPrompt, int maxOutputTokens) {
        Map<String, Object> body = new LinkedHashMap<>();

        // System instruction
        body.put("systemInstruction", Map.of(
                "parts", List.of(Map.of("text", systemInstruction))
        ));

        // User message
        body.put("contents", List.of(
                Map.of("parts", List.of(Map.of("text", userPrompt)))
        ));

        // Force JSON output
        body.put("generationConfig", Map.of(
                "responseMimeType", "application/json",
                "temperature", 0.4,
                "maxOutputTokens", maxOutputTokens
        ));

        return body;
    }

    private String extractText(JsonNode root) {
        JsonNode candidates = root.path("candidates");
        if (candidates.isArray() && candidates.size() > 0) {
            JsonNode parts = candidates.get(0).path("content").path("parts");
            if (parts.isArray() && parts.size() > 0) {
                return parts.get(0).path("text").asText();
            }
        }

        // Check for error block in response
        if (root.has("error")) {
            String message = root.path("error").path("message").asText("unknown error");
            throw new RuntimeException("Gemini API error: " + message);
        }

        throw new RuntimeException("Could not find text in Gemini response: " + root);
    }

    private String extractValue(String prompt, String prefix, String defaultValue) {
        if (prompt == null) return defaultValue;
        int index = prompt.indexOf(prefix);
        if (index == -1) return defaultValue;
        int start = index + prefix.length();
        int end   = prompt.indexOf("\n", start);
        if (end == -1) end = prompt.length();
        String val = prompt.substring(start, end).trim();
        return val.isEmpty() ? defaultValue : val;
    }

    // -----------------------------------------------------------------------
    // Fallback responses (used when API key is missing or call fails)
    // These give the app a working local demo without any API key.
    // -----------------------------------------------------------------------

    private String getFallbackResponse(String systemInstruction, String userPrompt) {
        if (systemInstruction.contains("ATS (Applicant Tracking System) simulator")) {
            String role = extractValue(userPrompt, "Target Job Role:", "Software Engineer");
            String resumeText = userPrompt.toLowerCase();
            // Compute a rough score from resume content so the fallback isn't always 82
            // Factor 1: keyword presence (common tech keywords)
            String[] techKeywords = {"java", "python", "react", "spring", "sql", "docker",
                    "kubernetes", "aws", "git", "rest", "api", "agile", "scrum"};
            long keywordsFound = java.util.Arrays.stream(techKeywords)
                    .filter(resumeText::contains).count();
            int keywordScore = (int) Math.min(50, keywordsFound * 6);
            // Factor 2: structure signals
            int structureScore = 0;
            if (resumeText.contains("experience")) structureScore += 8;
            if (resumeText.contains("education"))  structureScore += 7;
            if (resumeText.contains("skills"))     structureScore += 8;
            if (resumeText.contains("project"))    structureScore += 7;
            // Factor 3: readability signals
            int readabilityScore = 0;
            if (resumeText.contains("developed")) readabilityScore += 5;
            if (resumeText.contains("managed") || resumeText.contains("led")) readabilityScore += 5;
            if (resumeText.contains("%") || resumeText.contains("increased") || resumeText.contains("reduced")) readabilityScore += 10;
            int computedScore = Math.min(95, Math.max(25, keywordScore + structureScore + readabilityScore));
            return String.format("""
            {
              "atsScore": %d,
              "formattingIssues": [
                "Single-column layout recommended for maximum ATS parseability",
                "Ensure section headings match standard ATS keywords: Experience, Education, Skills"
              ],
              "keywordMatch": {
                "matchedKeywords": ["Git", "REST APIs", "SQL"],
                "missingKeywords": ["%s", "Docker", "Unit Testing", "CI/CD"]
              },
              "strengths": [
                "Clear project descriptions demonstrating technical impact",
                "Includes relevant technical skills section"
              ],
              "weaknesses": [
                "Missing quantified achievements (add numbers/percentages)",
                "Some target role keywords absent from resume"
              ],
              "sectionFeedback": {
                "summary": "Add a 2-3 sentence summary targeting the %s role specifically.",
                "experience": "Start each bullet with a strong action verb and add measurable outcomes.",
                "skills": "Group skills by category: Languages, Frameworks, Tools, Cloud.",
                "education": "Include graduation year and relevant coursework if recent graduate."
              }
            }
            """, computedScore, role, role);

        } else if (systemInstruction.contains("recommends REAL, SPECIFIC learning resources")) {
            String role = extractValue(userPrompt, "Target Job Role:", "Software Engineer");
            boolean isFrontend = role.toLowerCase().contains("front")
                    || role.toLowerCase().contains("react")
                    || role.toLowerCase().contains("ui")
                    || role.toLowerCase().contains("web");
            if (isFrontend) {
                return """
                {
                  "currentSkills": ["HTML", "CSS", "JavaScript"],
                  "requiredSkillsForRole": ["JavaScript", "React", "TypeScript", "TailwindCSS", "Redux"],
                  "skillGaps": [
                    {
                      "skill": "React",
                      "whyItMatters": "Essential library for building modern user interfaces for the %s role.",
                      "priority": "high",
                      "recommendedResources": [
                        {"title": "React - The Complete Guide", "platform": "Udemy", "type": "course"},
                        {"title": "Official React Documentation", "platform": "Official Docs", "type": "tutorial"}
                      ],
                      "estimatedTimeToLearn": "1-2 weeks"
                    },
                    {
                      "skill": "TypeScript",
                      "whyItMatters": "Provides static typing, improving code maintainability and catching bugs early.",
                      "priority": "high",
                      "recommendedResources": [
                        {"title": "TypeScript Course for Beginners", "platform": "YouTube", "type": "tutorial"}
                      ],
                      "estimatedTimeToLearn": "1 week"
                    }
                  ]
                }
                """.formatted(role);
            } else {
                return """
                {
                  "currentSkills": ["Java", "SQL"],
                  "requiredSkillsForRole": ["Java", "Spring Boot", "Docker", "MongoDB", "Kubernetes"],
                  "skillGaps": [
                    {
                      "skill": "Spring Boot",
                      "whyItMatters": "Standard framework for building enterprise-grade backend APIs for %s roles.",
                      "priority": "high",
                      "recommendedResources": [
                        {"title": "Spring Boot Tutorial", "platform": "YouTube", "type": "tutorial"}
                      ],
                      "estimatedTimeToLearn": "2 weeks"
                    },
                    {
                      "skill": "Docker",
                      "whyItMatters": "Crucial for containerizing and deploying backend microservices.",
                      "priority": "medium",
                      "recommendedResources": [
                        {"title": "Docker Crash Course", "platform": "freeCodeCamp", "type": "tutorial"}
                      ],
                      "estimatedTimeToLearn": "1 week"
                    }
                  ]
                }
                """.formatted(role);
            }

        } else if (systemInstruction.contains("preparing to interview this specific candidate")) {
            String role = extractValue(userPrompt, "Target Job Role:", "Software Engineer");
            return """
            {
              "questions": [
                {
                  "question": "Walk me through a project where you built something end-to-end as a %s.",
                  "basedOn": "Target role",
                  "type": "technical",
                  "whatAGoodAnswerIncludes": "Mentions tech stack choices, challenges faced, and how they were resolved."
                },
                {
                  "question": "What was the hardest technical problem you encountered in your listed projects, and how did you solve it?",
                  "basedOn": "Project experience",
                  "type": "technical",
                  "whatAGoodAnswerIncludes": "Clear problem definition, trade-off analysis, and a concrete solution."
                },
                {
                  "question": "Tell me about a time you had to learn a new technology quickly under pressure.",
                  "basedOn": "Adaptability",
                  "type": "behavioral",
                  "whatAGoodAnswerIncludes": "STAR format: situation, task, action taken, result achieved."
                },
                {
                  "question": "Describe a disagreement with a teammate on a technical decision. How was it resolved?",
                  "basedOn": "Collaboration",
                  "type": "behavioral",
                  "whatAGoodAnswerIncludes": "Professional conflict resolution, data-driven discussion, mutual agreement."
                }
              ]
            }
            """.formatted(role);

        } else if (systemInstruction.contains("week-by-week study plan")) {
            String skillGapsStr = extractValue(userPrompt, "Skill gaps:", "React, Docker, System Design");
            String[] gaps = skillGapsStr.split(",");
            String gap1 = gaps.length > 0 ? gaps[0].trim() : "React";
            String gap2 = gaps.length > 1 ? gaps[1].trim() : "Docker";
            String gap3 = gaps.length > 2 ? gaps[2].trim() : "System Design";
            return """
            {
              "totalDurationWeeks": 8,
              "phases": [
                {
                  "phaseName": "Phase 1: Foundations of %s",
                  "weeks": "Weeks 1-4",
                  "focusSkills": ["%s"],
                  "milestones": ["Build a small prototype using %s"],
                  "resources": [
                    {"title": "%s Crash Course", "platform": "YouTube", "type": "tutorial"}
                  ]
                },
                {
                  "phaseName": "Phase 2: %s and %s",
                  "weeks": "Weeks 5-8",
                  "focusSkills": ["%s", "%s"],
                  "milestones": ["Deploy a project using %s"],
                  "resources": [
                    {"title": "%s and %s Deep Dive", "platform": "Udemy", "type": "course"}
                  ]
                }
              ],
              "successMetrics": ["Build and deploy a final project using all three skills"]
            }
            """.formatted(gap1, gap1, gap1, gap1, gap2, gap3, gap2, gap3, gap2, gap2, gap3);

        } else if (systemInstruction.contains("cover letter")) {
            String company  = extractValue(userPrompt, "Company:", "the company");
            String jobTitle = extractValue(userPrompt, "Job Title:", "Software Engineer");
            return """
            {
              "coverLetter": "Dear Hiring Manager at %s,\\n\\nI am excited to apply for the %s position. My background in software development and passion for building impactful products make me a strong fit for your team.\\n\\nI look forward to discussing how I can contribute.\\n\\nSincerely,\\nCandidate",
              "keyPointsHighlighted": ["Relevant technical skills", "Enthusiasm for the role at %s"]
            }
            """.formatted(company, jobTitle, company);

        } else if (systemInstruction.contains("rejection")) {
            return """
            {
              "commonPattern": "Most rejections occur during resume screening or the technical round.",
              "suggestion": "Tailor your resume keywords to each job description and practice coding challenges daily."
            }
            """;

        } else {
            // Default: career recommendations
            String education    = extractValue(userPrompt, "Education:", "Computer Science");
            String skills       = extractValue(userPrompt, "Skills:", "Java, Python");
            String experience   = extractValue(userPrompt, "Experience:", "software development");
            String[] skillArray = skills.split(",");
            String primary      = skillArray.length > 0 ? skillArray[0].trim() : "Software";
            String secondary    = skillArray.length > 1 ? skillArray[1].trim() : "Problem Solving";
            return """
            {
              "recommendations": [
                {
                  "title": "%s Engineer",
                  "matchScore": 92,
                  "reasoning": "Your background in %s with %s skills aligns well with this path.",
                  "topSkillsToDevelop": ["System Design", "Cloud Infrastructure"],
                  "estimatedSalaryRange": "$90,000 - $120,000",
                  "sampleJobTitlesToSearch": ["Junior %s Engineer", "Associate Software Engineer"]
                },
                {
                  "title": "Full Stack Developer",
                  "matchScore": 85,
                  "reasoning": "Your experience in %s makes a full-stack transition natural.",
                  "topSkillsToDevelop": ["%s", "React", "CI/CD"],
                  "estimatedSalaryRange": "$95,000 - $125,000",
                  "sampleJobTitlesToSearch": ["Full Stack Developer", "Software Engineer"]
                }
              ],
              "transferableSkillsSummary": "Strong foundations in %s and %s with practical project experience.",
              "alternativePaths": ["Technical Consultant", "Solutions Architect"]
            }
            """.formatted(primary, education, skills, primary, experience, secondary, primary, secondary);
        }
    }
}
