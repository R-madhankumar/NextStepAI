package com.nextstep.ai.controller;

import com.nextstep.ai.model.Application;
import com.nextstep.ai.model.User;
import com.nextstep.ai.repository.ApplicationRepository;
import com.nextstep.ai.service.CoverLetterService;
import com.nextstep.ai.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/applications")
public class ApplicationController {

    private final ApplicationRepository applicationRepository;
    private final CoverLetterService coverLetterService;
    private final UserService userService;

    public ApplicationController(ApplicationRepository applicationRepository,
                                 CoverLetterService coverLetterService,
                                 UserService userService) {
        this.applicationRepository = applicationRepository;
        this.coverLetterService = coverLetterService;
        this.userService = userService;
    }

    @PostMapping
    public ResponseEntity<?> createApplication(@RequestBody Application application, Principal principal) {
        User user = userService.findByEmail(principal.getName());
        if (user == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }

        if (application.getCompanyName() == null || application.getCompanyName().trim().isEmpty() ||
            application.getJobTitle() == null || application.getJobTitle().trim().isEmpty() ||
            application.getStatus() == null || application.getStatus().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "companyName, jobTitle, and status are required."));
        }

        application.setUserId(user.getId());
        Application saved = applicationRepository.save(application);
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateApplication(@PathVariable String id, @RequestBody Application updatedFields, Principal principal) {
        User user = userService.findByEmail(principal.getName());
        if (user == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }

        Application existing = applicationRepository.findById(id).orElse(null);
        if (existing == null) {
            return ResponseEntity.notFound().build();
        }

        if (!existing.getUserId().equals(user.getId())) {
            return ResponseEntity.status(403).body(Map.of("error", "Forbidden"));
        }

        if (updatedFields.getStatus() != null) {
            existing.setStatus(updatedFields.getStatus());
        }
        if (updatedFields.getNotes() != null) {
            existing.setNotes(updatedFields.getNotes());
        }
        if (updatedFields.getRejectionStage() != null) {
            existing.setRejectionStage(updatedFields.getRejectionStage());
        }

        Application saved = applicationRepository.save(existing);
        return ResponseEntity.ok(saved);
    }

    @GetMapping
    public ResponseEntity<?> listApplications(Principal principal) {
        User user = userService.findByEmail(principal.getName());
        if (user == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }

        List<Application> applications = applicationRepository.findByUserIdOrderByAppliedDateDesc(user.getId());
        return ResponseEntity.ok(applications);
    }

    @GetMapping("/post-mortem")
    public ResponseEntity<?> getPostMortem(Principal principal) {
        User user = userService.findByEmail(principal.getName());
        if (user == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }

        Map<String, String> analysis = coverLetterService.runRejectionPostMortem(user.getId());
        return ResponseEntity.ok(analysis);
    }
}
