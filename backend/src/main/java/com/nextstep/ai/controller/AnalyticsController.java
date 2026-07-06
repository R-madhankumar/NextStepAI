package com.nextstep.ai.controller;

import com.nextstep.ai.model.*;
import com.nextstep.ai.repository.*;
import com.nextstep.ai.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final InterviewSessionRepository sessionRepository;
    private final InterviewSessionSummaryRepository summaryRepository;
    private final ResumeRepository resumeRepository;
    private final AtsReportRepository atsReportRepository;
    private final SkillGapReportRepository skillGapReportRepository;
    private final LearningRoadmapRepository roadmapRepository;
    private final ApplicationRepository applicationRepository;
    private final UserService userService;

    private static final DateTimeFormatter DATE_FORMATTER = 
            DateTimeFormatter.ofPattern("yyyy-MM-dd").withZone(ZoneId.systemDefault());

    public AnalyticsController(InterviewSessionRepository sessionRepository,
                               InterviewSessionSummaryRepository summaryRepository,
                               ResumeRepository resumeRepository,
                               AtsReportRepository atsReportRepository,
                               SkillGapReportRepository skillGapReportRepository,
                               LearningRoadmapRepository roadmapRepository,
                               ApplicationRepository applicationRepository,
                               UserService userService) {
        this.sessionRepository = sessionRepository;
        this.summaryRepository = summaryRepository;
        this.resumeRepository = resumeRepository;
        this.atsReportRepository = atsReportRepository;
        this.skillGapReportRepository = skillGapReportRepository;
        this.roadmapRepository = roadmapRepository;
        this.applicationRepository = applicationRepository;
        this.userService = userService;
    }

    @GetMapping("/summary")
    public ResponseEntity<?> getSummary(Principal principal) {
        User user = userService.findByEmail(principal.getName());
        if (user == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }
        String userId = user.getId();

        // 1. Interview Score Trend
        List<InterviewSession> completedSessions = 
                sessionRepository.findByUserIdAndStatusOrderByStartedAtAsc(userId, InterviewStatus.COMPLETE);
        List<Map<String, Object>> interviewTrend = new ArrayList<>();
        for (InterviewSession session : completedSessions) {
            Optional<InterviewSessionSummary> summaryOpt = summaryRepository.findBySessionId(session.getId());
            if (summaryOpt.isPresent()) {
                String dateStr = DATE_FORMATTER.format(session.getStartedAt());
                interviewTrend.add(Map.of(
                        "date", dateStr,
                        "score", summaryOpt.get().getOverallScore()
                ));
            }
        }

        // 2. ATS Score Trend
        List<Resume> resumes = resumeRepository.findByUserIdOrderByUploadedAtDesc(userId);
        List<Resume> chronologicalResumes = new ArrayList<>(resumes);
        Collections.reverse(chronologicalResumes); // order by upload date asc
        
        List<Map<String, Object>> atsTrend = new ArrayList<>();
        for (Resume resume : chronologicalResumes) {
            Optional<AtsReport> reportOpt = atsReportRepository.findByResumeId(resume.getId());
            if (reportOpt.isPresent()) {
                String dateStr = DATE_FORMATTER.format(Instant.ofEpochMilli(resume.getUploadedAt()));
                atsTrend.add(Map.of(
                        "date", dateStr,
                        "score", reportOpt.get().getAtsScore()
                ));
            }
        }

        // 3. Skills Mastered & Remaining (from the latest Skill Gap Report)
        List<String> skillsMastered = new ArrayList<>();
        List<String> skillsRemaining = new ArrayList<>();
        if (!resumes.isEmpty()) {
            Resume latestResume = resumes.get(0);
            Optional<SkillGapReport> reportOpt = skillGapReportRepository.findByResumeId(latestResume.getId());
            if (reportOpt.isPresent()) {
                SkillGapReport report = reportOpt.get();
                if (report.getCurrentSkills() != null) {
                    skillsMastered.addAll(report.getCurrentSkills());
                }
                if (report.getSkillGaps() != null) {
                    skillsRemaining.addAll(report.getSkillGaps().stream()
                            .map(SkillGapReport.SkillGap::getSkill)
                            .collect(Collectors.toList()));
                }
            }
        }

        // 4. Application Funnel Counts
        List<Application> apps = applicationRepository.findByUserId(userId);
        long applied = apps.stream().filter(a -> "APPLIED".equalsIgnoreCase(a.getStatus())).count();
        long interviewing = apps.stream().filter(a -> "INTERVIEWING".equalsIgnoreCase(a.getStatus())).count();
        long offers = apps.stream().filter(a -> "OFFER".equalsIgnoreCase(a.getStatus())).count();
        long rejected = apps.stream().filter(a -> "REJECTED".equalsIgnoreCase(a.getStatus())).count();

        Map<String, Long> applicationFunnel = Map.of(
                "applied", applied,
                "interviewing", interviewing,
                "offers", offers,
                "rejected", rejected
        );

        // 5. Next Milestone from the active roadmap
        String nextMilestone = "No active roadmap. Set your hours per week to generate one!";
        Optional<LearningRoadmap> activeRoadmapOpt = roadmapRepository.findFirstByUserIdOrderByCreatedAtDesc(userId);
        if (activeRoadmapOpt.isPresent()) {
            LearningRoadmap roadmap = activeRoadmapOpt.get();
            if (roadmap.getPhases() != null && !roadmap.getPhases().isEmpty()) {
                LearningRoadmap.RoadmapPhase firstPhase = roadmap.getPhases().get(0);
                if (firstPhase.getMilestones() != null && !firstPhase.getMilestones().isEmpty()) {
                    nextMilestone = firstPhase.getPhaseName() + ": " + firstPhase.getMilestones().get(0);
                }
            }
        }

        Map<String, Object> summary = new HashMap<>();
        summary.put("interviewScoreTrend", interviewTrend);
        summary.put("atsScoreTrend", atsTrend);
        summary.put("skillsMastered", skillsMastered);
        summary.put("skillsRemaining", skillsRemaining);
        summary.put("applicationFunnel", applicationFunnel);
        summary.put("nextMilestone", nextMilestone);

        return ResponseEntity.ok(summary);
    }
}
