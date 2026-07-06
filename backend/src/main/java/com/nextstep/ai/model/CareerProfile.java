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
@Document(collection = "career_profiles")
public class CareerProfile {
    @Id
    private String id;
    private String userId;
    private String education;
    private List<String> skills;
    private String experience;
    private List<String> interests;
    private List<String> values;
    private long updatedAt;
}
