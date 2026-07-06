package com.nextstep.ai.repository;

import com.nextstep.ai.model.CoverLetter;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CoverLetterRepository extends MongoRepository<CoverLetter, String> {
    List<CoverLetter> findByUserIdOrderByCreatedAtDesc(String userId);
}
