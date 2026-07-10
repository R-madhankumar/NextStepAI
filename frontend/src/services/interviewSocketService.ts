import { Client, IMessage } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import type {
  AnswerRequest,
  InterviewServerMessage,
  StartInterviewRequest,
} from "../types/interview";

const defaultWsUrl = typeof window !== 'undefined'
  ? `${window.location.origin}/ws/interview`
  : 'http://localhost:8080/ws/interview'

const WS_URL = import.meta.env.VITE_WS_URL || defaultWsUrl;

export type ConnectionStatus = "disconnected" | "connecting" | "connected" | "error";

/**
 * Thin client around STOMP-over-SockJS for a single interview session.
 *
 * Phase 5 changes:
 *  - ConnectionStatus adds "error" so the UI can show a real status pill
 *  - onError callback exposes the actual error text to the caller instead
 *    of swallowing it; InterviewPage logs + surfaces it to the user
 *  - STOMP destinations are unchanged and match the backend exactly:
 *      send:      /app/interview/{sessionId}/start
 *      send:      /app/interview/{sessionId}/answer
 *      subscribe: /topic/interview/{sessionId}
 */
export class InterviewSocketService {
  private client: Client;
  private sessionId: string;
  private onMessage: (msg: InterviewServerMessage) => void;
  private onStatusChange: (status: ConnectionStatus) => void;
  private onError: (detail: string) => void;

  constructor(
    sessionId: string,
    onMessage: (msg: InterviewServerMessage) => void,
    onStatusChange: (status: ConnectionStatus) => void = () => {},
    onError: (detail: string) => void = () => {},
  ) {
    this.sessionId = sessionId;
    this.onMessage = onMessage;
    this.onStatusChange = onStatusChange;
    this.onError = onError;

    this.client = new Client({
      webSocketFactory: () => new SockJS(WS_URL) as unknown as WebSocket,
      reconnectDelay: 3000,

      onConnect: () => {
        this.onStatusChange("connected");
        this.client.subscribe(
          `/topic/interview/${this.sessionId}`,
          (message: IMessage) => {
            try {
              const payload = JSON.parse(message.body) as InterviewServerMessage;
              this.onMessage(payload);
            } catch (parseErr) {
              const detail = `Failed to parse server message: ${parseErr}`;
              console.error("[InterviewSocket]", detail, message.body);
              this.onError(detail);
            }
          },
        );
      },

      onDisconnect: () => this.onStatusChange("disconnected"),
      onWebSocketClose: () => this.onStatusChange("disconnected"),

      // Expose real STOMP/WebSocket errors — previously these were swallowed
      onStompError: (frame) => {
        const detail = frame.headers?.message ?? frame.body ?? "STOMP error";
        console.error("[InterviewSocket] STOMP error:", detail);
        this.onStatusChange("error");
        this.onError(detail);
      },
      onWebSocketError: (evt) => {
        const detail =
          (evt as any)?.message ?? "WebSocket connection failed. Is the backend running?";
        console.error("[InterviewSocket] WebSocket error:", detail);
        this.onStatusChange("error");
        this.onError(detail);
      },
    });
  }

  connect() {
    this.onStatusChange("connecting");
    this.client.activate();
  }

  disconnect() {
    this.client.deactivate();
  }

  startInterview(request: StartInterviewRequest): void {
    if (!this.client.connected) {
      const msg = "Cannot start interview: WebSocket is not connected yet. Please wait for the status to show 'connected' and try again.";
      console.error("[InterviewSocket]", msg);
      this.onError(msg);
      return;
    }
    console.debug("[InterviewSocket] → start", `/app/interview/${this.sessionId}/start`, request);
    this.client.publish({
      destination: `/app/interview/${this.sessionId}/start`,
      body: JSON.stringify(request),
    });
  }

  sendAnswer(request: AnswerRequest): void {
    if (!this.client.connected) {
      this.onError("Cannot send answer: WebSocket disconnected.");
      return;
    }
    console.debug("[InterviewSocket] → answer", request.answerText.substring(0, 40));
    this.client.publish({
      destination: `/app/interview/${this.sessionId}/answer`,
      body: JSON.stringify(request),
    });
  }
}

export function createSessionId(): string {
  return `sess-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
