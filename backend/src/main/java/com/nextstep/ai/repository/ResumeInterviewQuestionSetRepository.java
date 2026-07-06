package com.nextstep.ai.repository;

import com.nextstep.ai.model.ResumeInterviewQuestionSet;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.Optional;

public interface ResumeInterviewQuestionSetRepository extends MongoRepository<ResumeInterviewQuestionSet, String> {
    Optional<ResumeInterviewQuestionSet> findByResumeId(String resumeId);
}
