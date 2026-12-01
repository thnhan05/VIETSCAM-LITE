import { useCallback, useEffect, useRef, useState } from 'react'

interface UseSpeechRecognitionOptions {
  lang?: string
  continuous?: boolean
  onFinalTranscript?: (text: string) => void
}

interface SpeechRecognitionErrorEventLike {
  error: string
}

interface SpeechRecognitionResultLike {
  isFinal: boolean
  0: { transcript: string }
}

interface SpeechRecognitionEventLike {
  resultIndex: number
  results: ArrayLike<SpeechRecognitionResultLike>
}

interface SpeechRecognitionInstance {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  onstart: (() => void) | null
  onend: (() => void) | null
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionInstance
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance
  }
}

export function useSpeechRecognition({
  lang = 'vi-VN',
  continuous = false,
  onFinalTranscript,
}: UseSpeechRecognitionOptions) {
  const [isListening, setIsListening] = useState(false)
  const [interimTranscript, setInterimTranscript] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)
  const shouldKeepListeningRef = useRef(false)
  const onFinalRef = useRef(onFinalTranscript)

  useEffect(() => {
    onFinalRef.current = onFinalTranscript
  }, [onFinalTranscript])

  const isSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)

  const stopListening = useCallback(() => {
    shouldKeepListeningRef.current = false
    setInterimTranscript('')
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {
        // ignore stop errors when already stopped
      }
    }
    setIsListening(false)
  }, [])

  const startListening = useCallback(
    (overrideLang?: string) => {
      if (!isSupported) {
        setErrorMessage(
          'Trình duyệt hiện tại chưa hỗ trợ nhận diện giọng nói Web Speech API. Vui lòng dùng Chrome/Edge hoặc nhập văn bản trực tiếp.'
        )
        return false
      }

      const RecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition
      if (!RecognitionCtor) return false

      // Abort any existing instance before starting fresh
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort()
        } catch {
          // ignore
        }
      }

      setErrorMessage(null)
      setInterimTranscript('')
      shouldKeepListeningRef.current = continuous

      const recognition = new RecognitionCtor()
      recognition.lang = overrideLang || lang
      recognition.continuous = continuous
      recognition.interimResults = true
      recognition.maxAlternatives = 1

      recognition.onstart = () => {
        setIsListening(true)
        setErrorMessage(null)
      }

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let interim = ''
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i]
          const transcript = result[0]?.transcript?.trim() || ''
          if (!transcript) continue

          if (result.isFinal) {
            setInterimTranscript('')
            onFinalRef.current?.(transcript)
          } else {
            interim = interim ? `${interim} ${transcript}` : transcript
          }
        }
        setInterimTranscript(interim)
      }

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          shouldKeepListeningRef.current = false
          setErrorMessage('Bạn chưa cấp quyền sử dụng Micro cho trình duyệt. Vui lòng cho phép Micro ở thanh địa chỉ.')
          setIsListening(false)
        } else if (event.error === 'no-speech') {
          // In continuous mode, silently let onend restart; in turn mode show helpful hint
          if (!continuous) {
            setErrorMessage('Chưa nghe rõ giọng nói. Hãy bấm Micro và nói gần hơn hoặc gõ phản hồi bên dưới.')
          }
        } else if (event.error === 'audio-capture') {
          shouldKeepListeningRef.current = false
          setErrorMessage('Không tìm thấy thiết bị Micro trên máy.')
          setIsListening(false)
        } else if (event.error !== 'aborted') {
          setErrorMessage(`Lỗi nhận diện giọng nói: ${event.error}`)
        }
      }

      recognition.onend = () => {
        setInterimTranscript('')
        if (shouldKeepListeningRef.current) {
          try {
            recognition.start()
            return
          } catch {
            // fall through to stopped state
          }
        }
        setIsListening(false)
      }

      recognitionRef.current = recognition
      try {
        recognition.start()
        return true
      } catch {
        setIsListening(false)
        return false
      }
    },
    [continuous, isSupported, lang]
  )

  useEffect(() => {
    return () => {
      shouldKeepListeningRef.current = false
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort()
        } catch {
          // ignore
        }
      }
    }
  }, [])

  return {
    isSupported,
    isListening,
    interimTranscript,
    errorMessage,
    startListening,
    stopListening,
  }
}
