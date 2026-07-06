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
@Document(collection = "career_recommendations")
public class CareerRecommendation {
    @Id
    private String id;
    private String userId;
    private String recommendationJson;
    private long createdAt;
}
