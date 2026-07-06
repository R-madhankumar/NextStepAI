package com.nextstep.ai.repository;

import com.nextstep.ai.model.SkillGapReport;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.Optional;

public interface SkillGapReportRepository extends MongoRepository<SkillGapReport, String> {
    Optional<SkillGapReport> findByResumeId(String resumeId);
}
