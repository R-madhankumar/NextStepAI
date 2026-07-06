package com.nextstep.ai.controller;

import com.nextstep.ai.model.*;
import com.nextstep.ai.service.ResumeAnalystService;
import com.nextstep.ai.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.security.Principal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/resume")
public class ResumeController {

    private final ResumeAnalystService analystService;
    private final UserService userService;

    public ResumeController(ResumeAnalystService analystService, UserService userService) {
        this.analystService = analystService;
        this.userService = userService;
    }

    @PostMapping("/upload")
    public ResponseEntity<?> uploadResume(
            @RequestParam("file") MultipartFile file,
            @RequestParam("targetRole") String targetRole,
            Principal principal) {
        User user = userService.findByEmail(principal.getName());
        if (user == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }

        try {
            Resume resume = analystService.uploadAndParse(user.getId(), file, targetRole);
            return ResponseEntity.ok(resume);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "Failed to upload and parse file: " + e.getMessage()));
        }
    }

    @PostMapping("/{id}/ats-scan")
    public ResponseEntity<?> runAtsScan(@PathVariable("id") String resumeId, Principal principal) {
        User user = userService.findByEmail(principal.getName());
        if (user == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }

        try {
            AtsReport report = analystService.runAtsScan(resumeId);
            return ResponseEntity.ok(report);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "ATS scanning failed: " + e.getMessage()));
        }
    }

    @PostMapping("/{id}/skill-gap")
    public ResponseEntity<?> runSkillGapAnalysis(
            @PathVariable("id") String resumeId,
            Principal principal) {
        User user = userService.findByEmail(principal.getName());
        if (user == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }

        try {
            SkillGapReport report = analystService.runSkillGapAnalysis(resumeId);
            return ResponseEntity.ok(report);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "Skill gap analysis failed: " + e.getMessage()));
        }
    }

    @PostMapping("/{id}/interview-questions")
    public ResponseEntity<?> runInterviewQuestions(@PathVariable("id") String resumeId, Principal principal) {
        User user = userService.findByEmail(principal.getName());
        if (user == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }

        try {
            ResumeInterviewQuestionSet questions = analystService.generateInterviewQuestions(resumeId);
            return ResponseEntity.ok(questions);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "Interview prep questions generation failed: " + e.getMessage()));
        }
    }

    @GetMapping("/{id}/full-report")
    public ResponseEntity<?> getFullReport(@PathVariable("id") String resumeId, Principal principal) {
        User user = userService.findByEmail(principal.getName());
        if (user == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }

        try {
            Map<String, Object> report = analystService.getFullReport(resumeId);
            return ResponseEntity.ok(report);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "Failed to retrieve full report: " + e.getMessage()));
        }
    }

    @GetMapping("/list")
    public ResponseEntity<?> getUserResumes(Principal principal) {
        User user = userService.findByEmail(principal.getName());
        if (user == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }

        List<Resume> resumes = analystService.getUserResumes(user.getId());
        return ResponseEntity.ok(resumes);
    }
}
