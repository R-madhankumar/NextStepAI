package com.nextstep.ai.controller;

import com.nextstep.ai.model.CareerProfile;
import com.nextstep.ai.model.CareerRecommendation;
import com.nextstep.ai.model.User;
import com.nextstep.ai.service.CareerService;
import com.nextstep.ai.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/career")
public class CareerController {

    private final CareerService careerService;
    private final UserService userService;

    public CareerController(CareerService careerService, UserService userService) {
        this.careerService = careerService;
        this.userService = userService;
    }

    @PostMapping("/profile")
    public ResponseEntity<?> saveProfile(@RequestBody CareerProfile profile, Principal principal) {
        User user = userService.findByEmail(principal.getName());
        if (user == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }

        CareerProfile saved = careerService.saveProfile(user.getId(), profile);
        return ResponseEntity.ok(saved);
    }

    @PostMapping("/recommendations")
    public ResponseEntity<?> getRecommendations(Principal principal) {
        User user = userService.findByEmail(principal.getName());
        if (user == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }

        try {
            CareerRecommendation recommendation = careerService.generateRecommendations(user.getId());
            return ResponseEntity.ok(recommendation);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/recommendations/history")
    public ResponseEntity<?> getHistory(Principal principal) {
        User user = userService.findByEmail(principal.getName());
        if (user == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }

        List<CareerRecommendation> history = careerService.getRecommendationsHistory(user.getId());
        return ResponseEntity.ok(history);
    }
}
