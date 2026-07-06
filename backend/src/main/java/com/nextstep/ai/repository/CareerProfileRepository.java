package com.nextstep.ai.repository;

import com.nextstep.ai.model.CareerProfile;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.Optional;

public interface CareerProfileRepository extends MongoRepository<CareerProfile, String> {
    Optional<CareerProfile> findByUserId(String userId);
}
