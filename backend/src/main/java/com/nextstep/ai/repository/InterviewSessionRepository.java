package com.nextstep.ai.repository;

import com.nextstep.ai.model.InterviewSession;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import com.nextstep.ai.model.InterviewStatus;
import java.util.List;

@Repository
public interface InterviewSessionRepository extends MongoRepository<InterviewSession, String> {
    List<InterviewSession> findByUserIdAndStatusOrderByStartedAtAsc(String userId, InterviewStatus status);
}
