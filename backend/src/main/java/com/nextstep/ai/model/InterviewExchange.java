package com.nextstep.ai.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "interview_exchanges")
public class InterviewExchange {

    @Id
    private String id;

    private String sessionId;

    private String questionText;
    private String questionType;

    private String answerText;

    private Integer score;
    private String whatWasGood;
    private String oneThingToImprove;
    private String encouragement;
    private boolean shouldFollowUp;

    private Instant timestamp;
}
