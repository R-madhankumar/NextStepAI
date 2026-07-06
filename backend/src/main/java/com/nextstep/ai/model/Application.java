package com.nextstep.ai.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Document(collection = "applications")
public class Application {
    @Id
    private String id;
    private String userId;
    private String companyName;
    private String jobTitle;
    private String status; // APPLIED | INTERVIEWING | OFFER | REJECTED
    private String appliedDate; // yyyy-MM-dd
    private String notes;
    private String rejectionStage; // Resume Screen | Technical Round | Behavioral Round | Manager Round | offer | etc.
}
