import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSpeechSynthesis } from "../../hooks/useSpeechSynthesis";
import { useSpeechRecognition } from "../../hooks/useSpeechRecognition";

interface Props {
  voiceModeOn: boolean;
  onToggleVoiceMode: (on: boolean) => void;
  synthesis: ReturnType<typeof useSpeechSynthesis>;
  recognition: ReturnType<typeof useSpeechRecognition>;
}

const DEFAULT_POS = { x: 16, y: 80 };

/**
 * Draggable floating voice-controls panel.
 *
 * Design choices:
 *  - position: fixed so it is completely outside the normal document flow;
 *    dragging it never shifts ChatWindow or AnswerInput.
 *  - Pointer events (pointerdown / pointermove / pointerup) work on both
 *    mouse and touch without separate handlers.
 *  - Initial position is top-left; user can drag anywhere on the viewport.
 *  - We keep the panel fully inside the viewport by clamping on pointerup.
 *  - The toggle is always visible; the rest collapses when voice mode is off
 *    to keep the handle small when not in use.
 */
export const DraggableVoiceControls: React.FC<Props> = ({
  voiceModeOn,
  onToggleVoiceMode,
  synthesis,
  recognition,
}) => {
  const [pos, setPos] = useState(DEFAULT_POS);
  const [dragging, setDragging] = useState(false);
  const panelRef  = useRef<HTMLDivElement>(null);
  const dragStart = useRef({ mx: 0, my: 0, px: 0, py: 0 });

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    // Only drag from the drag-handle strip, not from interactive controls inside
    const target = e.target as HTMLElement;
    if (
      target.tagName === "INPUT"  ||
      target.tagName === "SELECT" ||
      target.tagName === "BUTTON"
    ) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStart.current = { mx: e.clientX, my: e.clientY, px: pos.x, py: pos.y };
  }, [pos]);

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const dx = e.clientX - dragStart.current.mx;
    const dy = e.clientY - dragStart.current.my;
    setPos({ x: dragStart.current.px + dx, y: dragStart.current.py + dy });
  }, [dragging]);

  const onPointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    setDragging(false);
    // Clamp inside viewport
    const panel = panelRef.current;
    if (!panel) return;
    const { offsetWidth: w, offsetHeight: h } = panel;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    setPos((p) => ({
      x: Math.max(0, Math.min(p.x, vw - w)),
      y: Math.max(0, Math.min(p.y, vh - h)),
    }));
  }, [dragging]);

  return (
    <div
      ref={panelRef}
      className={`draggable-voice-panel${dragging ? " dragging" : ""}`}
      style={{ left: pos.x, top: pos.y }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
    >
      {/* Drag handle strip */}
      <div className="drag-handle" title="Drag to move">⠿</div>

      {/* Toggle */}
      <label className="voice-toggle-label">
        <input
          type="checkbox"
          checked={voiceModeOn}
          onChange={(e) => onToggleVoiceMode(e.target.checked)}
          style={{ accentColor: "var(--amber)", width: 14, height: 14 }}
        />
        🎙 Voice
      </label>

      {voiceModeOn && (
        <>
          {/* Voice picker */}
          <select
            value={synthesis.selectedVoiceURI || ""}
            onChange={(e) => synthesis.setSelectedVoiceURI(e.target.value)}
            className="voice-select"
            title="TTS voice"
          >
            {synthesis.voices.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name}
              </option>
            ))}
          </select>

          {/* Speed */}
          <div className="voice-speed-row">
            <span className="voice-speed-label">Speed</span>
            <input
              type="range"
              min={0.5}
              max={1.8}
              step={0.1}
              value={synthesis.rate}
              onChange={(e) => synthesis.setRate(parseFloat(e.target.value))}
              style={{ accentColor: "var(--amber)", width: 70 }}
            />
            <span className="voice-speed-value">{synthesis.rate.toFixed(1)}×</span>
          </div>

          {/* Mic button */}
          {recognition.supported && (
            <button
              type="button"
              onClick={
                recognition.isListening
                  ? recognition.stopListening
                  : recognition.startListening
              }
              className={`voice-mic-btn${recognition.isListening ? " listening" : ""}`}
            >
              {recognition.isListening ? "⏹ Stop" : "🎤 Speak"}
            </button>
          )}

          {/* Indicators */}
          {synthesis.speaking && (
            <span className="voice-indicator">🔊 Speaking…</span>
          )}
          {recognition.isListening && (
            <span className="voice-indicator voice-indicator-mic">● Listening…</span>
          )}
        </>
      )}
    </div>
  );
};
