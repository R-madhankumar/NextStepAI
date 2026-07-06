import { useState, useEffect, useCallback, KeyboardEvent } from "react";

// Chrome/Edge expose SpeechRecognition under a webkit prefix
declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }
}

interface Props {
  disabled: boolean;
  onSubmit: (text: string) => void;
  /** Called when user starts/stops mic so parent can track state */
  onListeningChange?: (listening: boolean) => void;
}

/**
 * Answer input bar — textarea | mic button | send button — all in one row.
 *
 * The mic button (🎤) starts STT using the browser's Web Speech API.
 * While listening the icon turns red/filled. Partial transcripts fill the
 * textarea in real-time so the user can review/edit before sending.
 * Tapping the mic again stops listening. Send works the same regardless of
 * whether text came from typing or speech.
 *
 * Hidden automatically on browsers that don't support SpeechRecognition
 * (Firefox, Safari) so the layout never breaks.
 */
export function AnswerInput({ disabled, onSubmit, onListeningChange }: Props) {
  const [value, setValue]           = useState("");
  const [isListening, setListening] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);

  // Detect browser support once on mount
  const supported =
    typeof window !== "undefined" &&
    !!(window.SpeechRecognition || window.webkitSpeechRecognition);

  // Notify parent whenever listening state changes
  useEffect(() => {
    onListeningChange?.(isListening);
  }, [isListening, onListeningChange]);

  const stopMic = useCallback(() => {
    recognition?.stop();
    setListening(false);
  }, [recognition]);

  const startMic = useCallback(() => {
    if (!supported || disabled) return;
    const SpeechRecognitionImpl =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SpeechRecognitionImpl();
    rec.continuous      = false;
    rec.interimResults  = true;
    rec.lang            = "en-US";

    rec.onresult = (event: any) => {
      const text = Array.from(event.results as any[])
        .map((r: any) => r[0].transcript)
        .join("");
      // Fill textarea live — user can see and edit before sending
      setValue(text);
    };

    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);

    setRecognition(rec);
    setListening(true);
    rec.start();
  }, [supported, disabled]);

  const toggleMic = () => {
    if (isListening) stopMic();
    else startMic();
  };

  const submit = () => {
    if (!value.trim() || disabled) return;
    // Stop mic if still running before submitting
    if (isListening) stopMic();
    onSubmit(value.trim());
    setValue("");
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className={`answer-input${isListening ? " answer-input--listening" : ""}`}>
      <textarea
        placeholder={
          isListening
            ? "Listening… speak your answer"
            : disabled
            ? "Waiting for the next question…"
            : "Type your answer… (Enter to send)"
        }
        value={value}
        disabled={disabled && !isListening}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        rows={2}
      />

      {/* Mic button — only shown when browser supports STT */}
      {supported && (
        <button
          type="button"
          className={`btn-mic${isListening ? " btn-mic--active" : ""}`}
          onClick={toggleMic}
          disabled={disabled && !isListening}
          aria-label={isListening ? "Stop listening" : "Speak answer"}
          title={isListening ? "Stop listening" : "Speak answer"}
        >
          {/* Static SVG mic — no animation, just color state change */}
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill={isListening ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="9" y="2" width="6" height="11" rx="3" />
            <path d="M5 10a7 7 0 0 0 14 0" />
            <line x1="12" y1="19" x2="12" y2="22" />
            <line x1="9"  y1="22" x2="15" y2="22" />
          </svg>
        </button>
      )}

      <button
        className="btn-send"
        onClick={submit}
        disabled={disabled || !value.trim()}
        aria-label="Send answer"
      >
        Send
      </button>
    </div>
  );
}
