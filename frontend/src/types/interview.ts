// Types mirroring the Phase 3 STOMP protocol (see docs/architecture).

export type QuestionType = "technical" | "behavioral" | "role-specific" | "follow-up";

export interface StartInterviewRequest {
  role: string;
  experienceLevel: string;
  companyType: string;
  userId?: string;
}

export interface AnswerRequest {
  answerText: string;
}

export interface QuestionMessage {
  type: "QUESTION";
  text: string;
  questionType: QuestionType;
}

export interface FeedbackMessage {
  type: "FEEDBACK";
  score: number;
  whatWasGood: string;
  oneThingToImprove: string;
  encouragement: string;
  tip: string;
}

export interface SessionSummary {
  overallScore: number;
  topStrength: string;
  topAreaToWorkOn: string;
  nextStepSuggestion: string;
}

export interface SessionCompleteMessage {
  type: "SESSION_COMPLETE";
  summary: SessionSummary;
}

export interface ErrorMessage {
  type: "ERROR";
  message: string;
}

export type InterviewServerMessage =
  | QuestionMessage
  | FeedbackMessage
  | SessionCompleteMessage
  | ErrorMessage;

/**
 * Chat transcript item shapes used by the UI.
 *
 * answer entries carry two extra flags introduced in Phase 5:
 *   wasSpoken — true when the text came from speech recognition (STT)
 *   isLive    — true while STT is still transcribing (partial result);
 *               the entry is updated in-place on every onresult event
 *               and flipped to false on onend
 */
export type ChatItem =
  | { kind: "question";  id: string; text: string;  questionType: QuestionType; wasSpoken: boolean }
  | { kind: "answer";    id: string; text: string;  wasSpoken: boolean; isLive: boolean }
  | { kind: "feedback";  id: string; feedback: FeedbackMessage; wasSpoken: boolean }
  | { kind: "error";     id: string; message: string };
