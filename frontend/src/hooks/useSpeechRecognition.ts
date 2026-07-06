import { useCallback, useRef, useState } from 'react'

// Chrome/Edge expose this under a webkit prefix; not in the standard TS lib yet.
declare global {
  interface Window {
    webkitSpeechRecognition: any
    SpeechRecognition: any
  }
}

/**
 * Wraps the browser's Web Speech Recognition API.
 * Only available in Chrome/Edge (and some Chromium-based browsers).
 * `supported` is false on Firefox/Safari — the UI hides the mic button in that case.
 */
export function useSpeechRecognition() {
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [supported] = useState(
    () => !!(window.SpeechRecognition || window.webkitSpeechRecognition)
  )
  const recognitionRef = useRef<any>(null)

  const startListening = useCallback(() => {
    if (!supported) return
    const SpeechRecognitionImpl =
      window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new SpeechRecognitionImpl()
    recognition.continuous = false   // single utterance per press
    recognition.interimResults = true // show partial transcripts as user speaks
    recognition.lang = 'en-US'

    recognition.onresult = (event: any) => {
      const text = Array.from(event.results)
        .map((r: any) => r[0].transcript)
        .join('')
      setTranscript(text)
    }

    recognition.onend = () => setIsListening(false)

    recognitionRef.current = recognition
    setTranscript('')
    setIsListening(true)
    recognition.start()
  }, [supported])

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop()
    setIsListening(false)
  }, [])

  return { isListening, transcript, startListening, stopListening, supported }
}
