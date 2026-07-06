package com.nextstep.ai.repository;

import com.nextstep.ai.model.InterviewSessionSummary;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface InterviewSessionSummaryRepository extends MongoRepository<InterviewSessionSummary, String> {

    Optional<InterviewSessionSummary> findBySessionId(String sessionId);
}
