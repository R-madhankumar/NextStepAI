package com.nextstep.ai.repository;

import com.nextstep.ai.model.AtsReport;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.Optional;

public interface AtsReportRepository extends MongoRepository<AtsReport, String> {
    Optional<AtsReport> findByResumeId(String resumeId);
}
