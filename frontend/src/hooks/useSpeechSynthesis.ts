import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Wraps the browser's built-in SpeechSynthesis API.
 *
 * Why the browser API and not a paid service like ElevenLabs:
 * - Free, zero backend cost, zero API keys, works offline.
 * - Acceptable quality for a mock interview tool.
 * - Easy to swap out later if nicer voices are genuinely needed.
 */
export function useSpeechSynthesis() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string | null>(null)
  const [rate, setRate] = useState(1) // 0.5 (slow) – 1.8 (fast), 1 = normal
  const [speaking, setSpeaking] = useState(false)
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null)

  useEffect(() => {
    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices()
      setVoices(available)
      if (available.length && !selectedVoiceURI) {
        // Prefer an English voice by default, fall back to whatever's first
        const defaultVoice =
          available.find((v) => v.lang.startsWith('en')) || available[0]
        setSelectedVoiceURI(defaultVoice.voiceURI)
      }
    }
    loadVoices()
    window.speechSynthesis.onvoiceschanged = loadVoices
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const speak = useCallback(
    (text: string) => {
      window.speechSynthesis.cancel() // stop anything currently playing
      const utterance = new SpeechSynthesisUtterance(text)
      const voice = voices.find((v) => v.voiceURI === selectedVoiceURI)
      if (voice) utterance.voice = voice
      utterance.rate = rate
      utterance.onstart = () => setSpeaking(true)
      utterance.onend = () => setSpeaking(false)
      utteranceRef.current = utterance
      window.speechSynthesis.speak(utterance)
    },
    [voices, selectedVoiceURI, rate]
  )

  const stop = useCallback(() => {
    window.speechSynthesis.cancel()
    setSpeaking(false)
  }, [])

  return { voices, selectedVoiceURI, setSelectedVoiceURI, rate, setRate, speak, stop, speaking }
}
