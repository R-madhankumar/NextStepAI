package com.nextstep.ai.dto;

import lombok.Builder;
import lombok.Value;

/**
 * Server -> Client payload pushed to /topic/interview/{sessionId}
 * { type: "FEEDBACK", score, tip, encouragement }
 *
 * "tip" bundles whatWasGood + oneThingToImprove into the compact shape the
 * protocol table describes, while the richer fields are kept too so the UI
 * can render them separately if it wants to.
 */
@Value
@Builder
public class FeedbackMessage {

    @Builder.Default
    String type = "FEEDBACK";

    int score;
    String whatWasGood;
    String oneThingToImprove;
    String encouragement;

    /** Combined "whatWasGood + oneThingToImprove" for clients that just want one short tip string. */
    String tip;
}
