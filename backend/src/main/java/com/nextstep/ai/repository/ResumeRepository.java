package com.nextstep.ai.repository;

import com.nextstep.ai.model.Resume;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface ResumeRepository extends MongoRepository<Resume, String> {
    List<Resume> findByUserIdOrderByUploadedAtDesc(String userId);
}
