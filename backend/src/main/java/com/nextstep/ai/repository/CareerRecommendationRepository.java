package com.nextstep.ai.repository;

import com.nextstep.ai.model.CareerRecommendation;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface CareerRecommendationRepository extends MongoRepository<CareerRecommendation, String> {
    List<CareerRecommendation> findByUserIdOrderByCreatedAtDesc(String userId);
}
