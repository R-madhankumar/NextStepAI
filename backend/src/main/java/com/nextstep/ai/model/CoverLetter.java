package com.nextstep.ai.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Document(collection = "cover_letters")
public class CoverLetter {
    @Id
    private String id;
    private String userId;
    private String jobTitle;
    private String companyName;
    private String coverLetterText;
    private List<String> keyPointsHighlighted;
    private long createdAt;
}
