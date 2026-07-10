import { useCallback, useEffect, useRef, useState } from "react";
import {
  ConnectionStatus,
  InterviewSocketService,
  createSessionId,
} from "../services/interviewSocketService";
import type {
  ChatItem,
  InterviewServerMessage,
  SessionSummary,
  StartInterviewRequest,
} from "../types/interview";

let itemCounter = 0;
const nextId = () => `item-${++itemCounter}`;

/**
 * Core hook for an interview session.
 *
 * Phase 5 changes:
 *
 * 1. Real error messages — onError callback from InterviewSocketService is
 *    wired to push an error ChatItem with the actual message text instead of
 *    a fixed "Couldn't start" string.  startInterview also guards against
 *    calling publish before the socket is connected.
 *
 * 2. Unified transcript — every event (question, answer, feedback) pushes
 *    into the same `items` array with wasSpoken tagging, so voice mode and
 *    text mode produce identical-looking transcripts.
 *
 * 3. Live STT support — pushLiveAnswer / finalizeLiveAnswer let
 *    InterviewPage update a single in-progress answer entry on every
 *    onresult event without creating duplicate bubbles.
 */
export function useInterviewSession() {
  const [status, setStatus]               = useState<ConnectionStatus>("disconnected");
  const [items, setItems]                 = useState<ChatItem[]>([]);
  const [awaitingFeedback, setAwaitingFeedback] = useState(false);
  const [sessionComplete, setSessionComplete]   = useState(false);
  const [summary, setSummary]             = useState<SessionSummary | null>(null);
  const [canAnswer, setCanAnswer]         = useState(false);
  const [connectionError, setConnectionError]   = useState<string | null>(null);

  const socketRef    = useRef<InterviewSocketService | null>(null);
  const sessionIdRef = useRef<string>(createSessionId());
  // Tracks the id of the in-progress live STT answer bubble so we can
  // update it in-place rather than appending a new entry every onresult tick.
  const liveEntryId  = useRef<string | null>(null);

  // ── Server → client message handler ────────────────────────────────────
  const handleServerMessage = useCallback((msg: InterviewServerMessage) => {
    if (msg.type === "QUESTION") {
      setAwaitingFeedback(false);
      setCanAnswer(true);
      setConnectionError(null);
      setItems((prev) => [
        ...prev,
        {
          kind: "question",
          id: nextId(),
          text: msg.text,
          questionType: msg.questionType,
          wasSpoken: false, // InterviewPage will flip this if voice mode is on
        },
      ]);
    } else if (msg.type === "FEEDBACK") {
      setAwaitingFeedback(false);
      setItems((prev) => [
        ...prev,
        {
          kind: "feedback",
          id: nextId(),
          feedback: msg,
          wasSpoken: false, // InterviewPage flips if voice mode is on
        },
      ]);
    } else if (msg.type === "SESSION_COMPLETE") {
      setSessionComplete(true);
      setCanAnswer(false);
      setSummary(msg.summary);
    } else if (msg.type === "ERROR") {
      setAwaitingFeedback(false);
      setCanAnswer(false);
      // Surface the real backend error message
      const detail = msg.message || "An unknown error occurred on the server.";
      console.error("[useInterviewSession] server ERROR:", detail);
      setConnectionError(detail);
      setItems((prev) => [...prev, { kind: "error", id: nextId(), message: detail }]);
    }
  }, []);

  // ── Socket error handler (transport/connection level) ──────────────────
  const handleSocketError = useCallback((detail: string) => {
    console.error("[useInterviewSession] socket error:", detail);
    setConnectionError(detail);
    setAwaitingFeedback(false);
    // Only push an error bubble if we already started (avoid noise before start)
    setItems((prev) => {
      if (prev.length === 0) return prev;
      return [...prev, { kind: "error", id: nextId(), message: detail }];
    });
  }, []);

  // ── Connect on mount ────────────────────────────────────────────────────
  useEffect(() => {
    const socket = new InterviewSocketService(
      sessionIdRef.current,
      handleServerMessage,
      setStatus,
      handleSocketError,
    );
    socketRef.current = socket;
    socket.connect();
    return () => socket.disconnect();
  }, [handleServerMessage, handleSocketError]);

  // ── Public API ──────────────────────────────────────────────────────────

  const startInterview = useCallback((request: StartInterviewRequest) => {
    setItems([]);
    setSessionComplete(false);
    setSummary(null);
    setConnectionError(null);
    liveEntryId.current = null;
    // Guard: if socket not connected yet, push a helpful error immediately
    if (status !== "connected") {
      const msg = `Cannot start: connection is "${status}". Wait for "connected" status and try again.`;
      console.error("[useInterviewSession]", msg);
      setConnectionError(msg);
      return false;
    }
    socketRef.current?.startInterview(request);
    return true;
  }, [status]);

  const submitAnswer = useCallback((answerText: string, wasSpoken = false) => {
    if (!answerText.trim()) return;
    // Finalize the live entry if there is one, otherwise add a new answer bubble
    setItems((prev) => {
      if (liveEntryId.current) {
        return prev.map((entry) =>
          entry.id === liveEntryId.current
            ? { ...entry, text: answerText, isLive: false } as ChatItem
            : entry,
        );
      }
      return [
        ...prev,
        { kind: "answer", id: nextId(), text: answerText, wasSpoken, isLive: false },
      ];
    });
    liveEntryId.current = null;
    setCanAnswer(false);
    setAwaitingFeedback(true);
    socketRef.current?.sendAnswer({ answerText });
  }, []);

  /**
   * Called on every STT onresult event with the partial transcript.
   * Creates a live answer bubble on first call, then updates it in-place.
   * The bubble shows a pulsing indicator while isLive === true.
   */
  const pushLiveAnswer = useCallback((partialText: string) => {
    setItems((prev) => {
      if (liveEntryId.current) {
        return prev.map((entry) =>
          entry.id === liveEntryId.current
            ? { ...entry, text: partialText } as ChatItem
            : entry,
        );
      }
      const id = nextId();
      liveEntryId.current = id;
      return [
        ...prev,
        { kind: "answer", id, text: partialText, wasSpoken: true, isLive: true },
      ];
    });
  }, []);

  /**
   * Called on STT onend. Marks the live entry as finalized (stops pulsing).
   */
  const finalizeLiveAnswer = useCallback(() => {
    if (!liveEntryId.current) return;
    setItems((prev) =>
      prev.map((entry) =>
        entry.id === liveEntryId.current
          ? { ...entry, isLive: false } as ChatItem
          : entry,
      ),
    );
    liveEntryId.current = null;
  }, []);

  /**
   * Marks the most recent question/feedback as spoken so the bubble shows
   * the speaker icon.  Called by InterviewPage after TTS fires.
   */
  const markLastAsSpoken = useCallback((kind: "question" | "feedback") => {
    setItems((prev) => {
      const idx = [...prev].reverse().findIndex((i) => i.kind === kind);
      if (idx === -1) return prev;
      const realIdx = prev.length - 1 - idx;
      return prev.map((item, i) =>
        i === realIdx ? { ...item, wasSpoken: true } : item,
      );
    });
  }, []);

  return {
    status,
    items,
    awaitingFeedback,
    canAnswer,
    sessionComplete,
    summary,
    connectionError,
    startInterview,
    submitAnswer,
    pushLiveAnswer,
    finalizeLiveAnswer,
    markLastAsSpoken,
  };
}
