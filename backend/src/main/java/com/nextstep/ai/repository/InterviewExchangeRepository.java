package com.nextstep.ai.repository;

import com.nextstep.ai.model.InterviewExchange;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface InterviewExchangeRepository extends MongoRepository<InterviewExchange, String> {

    List<InterviewExchange> findBySessionIdOrderByTimestampAsc(String sessionId);
}
