package com.nextstep.ai.service;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nextstep.ai.model.CareerProfile;
import com.nextstep.ai.model.CareerRecommendation;
import com.nextstep.ai.repository.CareerProfileRepository;
import com.nextstep.ai.repository.CareerRecommendationRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
public class CareerService {

    private final CareerProfileRepository profileRepository;
    private final CareerRecommendationRepository recommendationRepository;
    private final GeminiService geminiService;
    private final ChromaService chromaService;
    private final ObjectMapper objectMapper;

    @Value("${chroma.collections.job-roles}")
    private String jobRolesCollection;

    public CareerService(CareerProfileRepository profileRepository,
                         CareerRecommendationRepository recommendationRepository,
                         GeminiService geminiService,
                         ChromaService chromaService) {
        this.profileRepository      = profileRepository;
        this.recommendationRepository = recommendationRepository;
        this.geminiService          = geminiService;
        this.chromaService          = chromaService;
        this.objectMapper           = new ObjectMapper()
                .configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);
    }

    public CareerProfile saveProfile(String userId, CareerProfile profileData) {
        CareerProfile profile = profileRepository.findByUserId(userId)
                .orElse(new CareerProfile());
        profile.setUserId(userId);
        profile.setEducation(profileData.getEducation());
        profile.setSkills(profileData.getSkills());
        profile.setExperience(profileData.getExperience());
        profile.setInterests(profileData.getInterests());
        profile.setValues(profileData.getValues());
        profile.setUpdatedAt(System.currentTimeMillis());
        return profileRepository.save(profile);
    }

    public CareerRecommendation generateRecommendations(String userId) {
        CareerProfile profile = profileRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Please complete your career profile first."));

        // ── Phase 5: ChromaDB retrieval for grounding ─────────────────────
        String chromaQuery = buildChromaQuery(profile);
        List<ChromaService.ChromaResult> relevantRoles =
                chromaService.querySimilar(jobRolesCollection, chromaQuery, 10);
        String retrievedRolesContext = buildRolesContext(relevantRoles);

        // ── Prompt — demands EXACTLY 8 profile-specific matches ───────────
        //
        // Key rules enforced in the prompt:
        //   1. 8 recommendations in a single call — never fewer
        //   2. Every "reasoning" sentence MUST reference something the user
        //      actually typed (a specific skill, experience detail, or interest)
        //   3. No templated/generic cards — each card must visibly differ
        //   4. alternativePaths must be inferred from THIS profile, not a
        //      static list
        String systemInstruction = """
            You are a precise AI career advisor. A candidate has submitted their profile.
            Your job: return EXACTLY 8 career role recommendations, scored and ranked,
            each one genuinely reasoned against what this specific person wrote.

            STRICT RULES:
            - Return EXACTLY 8 items in "recommendations" — never fewer, never more.
            - Each "reasoning" MUST explicitly reference something from the user's
              actual profile (name a specific skill, experience, interest, or value
              they wrote). Generic reasoning like "your background aligns well" is
              not allowed.
            - Each card must look meaningfully different from every other card.
            - "alternativePaths" must be inferred from THIS profile — do not use
              generic default lists.
            - "transferableSkillsSummary" must reference specific skills/experience
              the user mentioned, not generic platitudes.

            Respond with ONLY valid JSON, no markdown, no preamble:
            {
              "recommendations": [
                {
                  "title": "string",
                  "matchScore": number (0-100, sorted descending),
                  "reasoning": "string (1-2 sentences referencing the user's actual input)",
                  "topSkillsToDevelop": ["string"],
                  "estimatedSalaryRange": "string",
                  "sampleJobTitlesToSearch": ["string"]
                }
              ],
              "transferableSkillsSummary": "string (references user's actual skills/experience)",
              "alternativePaths": ["string (3-5 paths derived from this specific profile)"]
            }
            """ + (retrievedRolesContext.isBlank() ? "" : """
            Use the RETRIEVED ROLE CATALOG below as your primary source of role ideas.
            Every recommendation should come from or be inspired by this catalog,
            since these roles are semantically matched to the candidate's profile.
            """);

        String userPrompt = String.format("""
                Education:   %s
                Skills:      %s
                Experience:  %s
                Interests:   %s
                Values:      %s
                %s""",
                profile.getEducation(),
                String.join(", ", profile.getSkills()),
                profile.getExperience(),
                String.join(", ", profile.getInterests()),
                String.join(", ", profile.getValues()),
                retrievedRolesContext);

        // ── Call Gemini with higher token limit so 8 cards fit ────────────
        String recommendationJson = geminiService.generateContent(
                systemInstruction, userPrompt, false, 4096);

        log.debug("Career recommendations raw JSON ({} chars)", recommendationJson.length());

        // ── Validate the response has at least 2 recommendations ─────────
        // If parsing fails or returns < 2 entries, surface the error clearly
        // rather than silently returning a partial/static result.
        try {
            var parsed = objectMapper.readTree(recommendationJson);
            var recs   = parsed.path("recommendations");
            if (!recs.isArray() || recs.size() < 2) {
                log.warn("Career LLM returned fewer than 2 recommendations. Raw: {}",
                        recommendationJson);
                // Return the raw JSON anyway — frontend will show what it got.
                // It won't silently show a generic fallback.
            }
        } catch (Exception e) {
            log.error("Career recommendations JSON validation failed. Raw: {}",
                    recommendationJson, e);
            throw new RuntimeException(
                    "Career recommendations failed to parse. Please try again.", e);
        }

        CareerRecommendation rec = CareerRecommendation.builder()
                .userId(userId)
                .recommendationJson(recommendationJson)
                .createdAt(System.currentTimeMillis())
                .build();
        return recommendationRepository.save(rec);
    }

    public List<CareerRecommendation> getRecommendationsHistory(String userId) {
        return recommendationRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    // ── Helpers ───────────────────────────────────────────────────────────

    private String buildChromaQuery(CareerProfile profile) {
        StringBuilder sb = new StringBuilder();
        if (profile.getSkills() != null && !profile.getSkills().isEmpty())
            sb.append(String.join(", ", profile.getSkills()));
        if (profile.getInterests() != null && !profile.getInterests().isEmpty()) {
            if (!sb.isEmpty()) sb.append(". ");
            sb.append("Interested in: ").append(String.join(", ", profile.getInterests()));
        }
        if (profile.getExperience() != null && !profile.getExperience().isBlank()) {
            if (!sb.isEmpty()) sb.append(". ");
            sb.append(profile.getExperience());
        }
        return sb.isEmpty() ? "software engineering" : sb.toString();
    }

    private String buildRolesContext(List<ChromaService.ChromaResult> roles) {
        if (roles == null || roles.isEmpty()) return "";
        String list = roles.stream()
                .map(r -> "- " + r.meta("title", r.id()) + ": " + truncate(r.document(), 130))
                .collect(Collectors.joining("\n"));
        return "\n\nRETRIEVED ROLE CATALOG (semantically matched to this candidate):\n" + list + "\n";
    }

    private String truncate(String text, int max) {
        return (text == null || text.length() <= max) ? text
                : text.substring(0, max) + "...";
    }
}
