import React from 'react'
import { useSpeechSynthesis } from '../../hooks/useSpeechSynthesis'
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition'

interface VoiceControlsProps {
  voiceModeOn: boolean
  onToggleVoiceMode: (on: boolean) => void
  synthesis: ReturnType<typeof useSpeechSynthesis>
  recognition: ReturnType<typeof useSpeechRecognition>
}

/**
 * VoiceControls — sits in the Interview page header when voice mode is toggled.
 *
 * Shows:
 *  • Toggle checkbox to enable/disable voice mode
 *  • (when on) Voice picker dropdown — browser's available TTS voices
 *  • (when on) Speed slider — 0.5× to 1.8×
 *  • (when on, browser supports it) Mic button to dictate answers
 */
export const VoiceControls: React.FC<VoiceControlsProps> = ({
  voiceModeOn,
  onToggleVoiceMode,
  synthesis,
  recognition,
}) => {
  return (
    <div
      id="voice-controls"
      className="card"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        padding: '11px 18px',
        flexWrap: 'wrap',
        borderRadius: 10,
      }}
    >
      {/* ── Toggle ─────────────────────────────────────────────────────── */}
      <label
        htmlFor="voice-mode-toggle"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: 13,
          fontWeight: 600,
          cursor: 'pointer',
          color: 'var(--color-text)',
        }}
      >
        <input
          type="checkbox"
          id="voice-mode-toggle"
          checked={voiceModeOn}
          onChange={(e) => onToggleVoiceMode(e.target.checked)}
          style={{ accentColor: 'var(--color-orange-500)', width: 15, height: 15 }}
        />
        🎙️ Voice mode
      </label>

      {/* ── Voice mode controls (shown only when on) ─────────────────── */}
      {voiceModeOn && (
        <>
          {/* Voice picker */}
          <select
            id="voice-picker"
            value={synthesis.selectedVoiceURI || ''}
            onChange={(e) => synthesis.setSelectedVoiceURI(e.target.value)}
            style={{
              padding: '6px 10px',
              borderRadius: 7,
              border: '1.5px solid var(--color-border)',
              fontSize: 13,
              background: 'var(--color-surface)',
              color: 'var(--color-text)',
              cursor: 'pointer',
              outline: 'none',
            }}
          >
            {synthesis.voices.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>

          {/* Speed slider */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 12, color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
              Speed
            </span>
            <input
              id="voice-speed"
              type="range"
              min={0.5}
              max={1.8}
              step={0.1}
              value={synthesis.rate}
              onChange={(e) => synthesis.setRate(parseFloat(e.target.value))}
              style={{ accentColor: 'var(--color-orange-500)', width: 90 }}
            />
            <span className="data-number" style={{ fontSize: 12, minWidth: 30 }}>
              {synthesis.rate.toFixed(1)}×
            </span>
          </div>

          {/* Mic button — hidden on browsers that don't support the API */}
          {recognition.supported && (
            <button
              id="voice-mic-toggle"
              type="button"
              onClick={
                recognition.isListening
                  ? recognition.stopListening
                  : recognition.startListening
              }
              className={recognition.isListening ? 'btn btn-primary' : 'btn btn-secondary'}
              style={{ padding: '6px 14px', fontSize: 13 }}
            >
              {recognition.isListening ? '⏹ Listening…' : '🎤 Speak answer'}
            </button>
          )}

          {/* Speaking indicator */}
          {synthesis.speaking && (
            <span style={{ fontSize: 12, color: 'var(--color-orange-500)', fontWeight: 600 }}>
              🔊 Speaking…
            </span>
          )}
        </>
      )}
    </div>
  )
}
