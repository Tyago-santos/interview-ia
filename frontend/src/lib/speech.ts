import { useCallback, useEffect, useRef, useState } from 'react'
import { USE_MOCKS } from './api'
import { backend, describeError } from './backend'

export type SpeechMode = 'voice' | 'text'

const STORAGE_KEY = 'interviewai:speech-mode'

type SpeechRecognitionAlternativeLike = {
  transcript: string
  confidence: number
}

type SpeechRecognitionResultLike = {
  readonly isFinal: boolean
  readonly length: number
  [index: number]: SpeechRecognitionAlternativeLike
}

type SpeechRecognitionResultListLike = {
  readonly length: number
  [index: number]: SpeechRecognitionResultLike
}

type SpeechRecognitionEventLike = {
  resultIndex: number
  results: SpeechRecognitionResultListLike
}

type SpeechRecognitionErrorLike = {
  error: string
  message?: string
}

interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  start: () => void
  stop: () => void
  abort: () => void
  onstart: (() => void) | null
  onend: (() => void) | null
  onerror: ((event: SpeechRecognitionErrorLike) => void) | null
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const scope = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    'SpeechSynthesisUtterance' in window
  )
}

export function getSpeechMode(): SpeechMode {
  if (typeof window === 'undefined') return 'voice'
  return window.localStorage.getItem(STORAGE_KEY) === 'text' ? 'text' : 'voice'
}

export function saveSpeechMode(mode: SpeechMode): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(STORAGE_KEY, mode)
}

function messageForSpeechError(error: string): string {
  switch (error) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Permita o acesso ao microfone no navegador para responder falando.'
    case 'audio-capture':
      return 'Nenhum microfone foi encontrado. Verifique o dispositivo e tente novamente.'
    case 'no-speech':
      return 'Não ouvi nada. Clique no microfone e fale novamente.'
    case 'network':
      return 'O reconhecimento de voz precisa de conexão. Verifique sua rede e tente novamente.'
    default:
      return 'Não foi possível captar sua voz. Tente novamente ou responda por texto.'
  }
}

type UseSpeechRecognitionOptions = {
  lang?: string
  onTranscript: (text: string) => void
}

export function useSpeechRecognition({
  lang = 'pt-BR',
  onTranscript,
}: UseSpeechRecognitionOptions) {
  const [supported] = useState(() => getSpeechRecognitionCtor() !== null)
  const [listening, setListening] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const ignoreResultsRef = useRef(false)
  const onTranscriptRef = useRef(onTranscript)
  onTranscriptRef.current = onTranscript

  useEffect(() => {
    if (!supported) return
    const Ctor = getSpeechRecognitionCtor()
    if (!Ctor) return

    const recognition = new Ctor()
    recognition.lang = lang
    recognition.continuous = true
    recognition.interimResults = false
    recognition.maxAlternatives = 1

    recognition.onstart = () => {
      setListening(true)
      setError(null)
    }
    recognition.onend = () => setListening(false)
    recognition.onerror = (event) => {
      setListening(false)
      if (event.error === 'aborted') return
      setError(messageForSpeechError(event.error))
    }
    recognition.onresult = (event) => {
      if (ignoreResultsRef.current) return
      let transcript = ''
      for (
        let index = event.resultIndex;
        index < event.results.length;
        index += 1
      ) {
        const result = event.results[index]
        if (result?.isFinal) transcript += result[0]?.transcript ?? ''
      }
      const text = transcript.trim()
      if (text) onTranscriptRef.current(text)
    }

    recognitionRef.current = recognition
    return () => {
      recognition.onstart = null
      recognition.onend = null
      recognition.onerror = null
      recognition.onresult = null
      try {
        recognition.abort()
      } catch {
        // ignora abortos durante o unmount
      }
      recognitionRef.current = null
    }
  }, [lang, supported])

  const start = useCallback(async () => {
    const recognition = recognitionRef.current
    if (!recognition) return

    ignoreResultsRef.current = false
    setError(null)

    if (navigator.mediaDevices?.getUserMedia) {
      let stream: MediaStream | null = null
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
          },
        })
      } catch (error) {
        setListening(false)
        setError(
          error instanceof DOMException
            ? error.name === 'NotAllowedError'
              ? 'Permita o acesso ao microfone no navegador para responder falando.'
              : error.name === 'NotFoundError' ||
                  error.name === 'DevicesNotFoundError'
                ? 'Nenhum microfone foi encontrado. Conecte ou habilite um dispositivo e tente novamente.'
                : error.name === 'NotReadableError' ||
                    error.name === 'TrackStartError'
                  ? 'O microfone está ocupado por outro aplicativo. Feche-o e tente novamente.'
                  : error.name === 'SecurityError'
                    ? 'O acesso ao microfone precisa de uma conexão segura (HTTPS) e permissão do navegador.'
                    : 'Não foi possível acessar o microfone. Verifique as configurações do navegador e tente novamente.'
            : 'Não foi possível acessar o microfone. Verifique as configurações do navegador e tente novamente.',
        )
        return
      } finally {
        stream?.getTracks().forEach((track) => track.stop())
      }
    }

    try {
      recognition.start()
    } catch {
      // start() lança se já estiver ativo; ignora
    }
  }, [])

  const stop = useCallback(() => {
    const recognition = recognitionRef.current
    if (!recognition) return
    try {
      recognition.stop()
    } catch {
      // ignora
    }
  }, [])

  const abort = useCallback(() => {
    const recognition = recognitionRef.current
    if (!recognition) return
    ignoreResultsRef.current = true
    try {
      recognition.abort()
    } catch {
      // ignora
    }
  }, [])

  const toggle = useCallback(() => {
    if (listening) stop()
    else start()
  }, [listening, start, stop])

  const clearError = useCallback(() => setError(null), [])

  return {
    supported,
    listening,
    error,
    start,
    stop,
    abort,
    toggle,
    clearError,
  }
}

export function useSpeechSynthesis(lang = 'pt-BR') {
  const [supported] = useState(() => isSpeechSynthesisSupported())
  const [speaking, setSpeaking] = useState(false)
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null)
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null)

  useEffect(() => {
    if (!supported) return
    const synth = window.speechSynthesis
    const loadVoices = () => {
      const voices = synth.getVoices()
      const normalized = lang.toLowerCase()
      voiceRef.current =
        voices.find((voice) => voice.lang.toLowerCase() === normalized) ??
        voices.find((voice) => voice.lang.toLowerCase().startsWith('pt')) ??
        null
    }

    loadVoices()
    synth.addEventListener('voiceschanged', loadVoices)
    return () => {
      synth.removeEventListener('voiceschanged', loadVoices)
      utteranceRef.current = null
      synth.cancel()
    }
  }, [lang, supported])

  const cancel = useCallback(() => {
    if (!supported) return
    utteranceRef.current = null
    window.speechSynthesis.cancel()
    setSpeaking(false)
  }, [supported])

  const speak = useCallback(
    (text: string) => {
      if (!supported) return
      const content = text.trim()
      if (!content) return

      utteranceRef.current = null
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(content)
      utterance.lang = lang
      utterance.rate = 1
      utterance.pitch = 1.02
      utterance.volume = 1
      if (voiceRef.current) utterance.voice = voiceRef.current
      utterance.onstart = () => {
        if (utteranceRef.current === utterance) setSpeaking(true)
      }
      utterance.onend = () => {
        if (utteranceRef.current === utterance) setSpeaking(false)
      }
      utterance.onerror = () => {
        if (utteranceRef.current === utterance) setSpeaking(false)
      }
      utteranceRef.current = utterance
      window.speechSynthesis.speak(utterance)
    },
    [lang, supported],
  )

  return { supported, speaking, speak, cancel }
}

type UseQuestionAudioOptions = {
  interviewId?: string
  fallback?: (text: string) => boolean
}

export function useQuestionAudio({
  interviewId,
  fallback,
}: UseQuestionAudioOptions) {
  const [loading, setLoading] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const cacheRef = useRef<Map<string, string>>(new Map())
  const requestRef = useRef(0)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      requestRef.current += 1
      const audio = audioRef.current
      if (audio) {
        audio.pause()
        audio.src = ''
      }
      for (const url of cacheRef.current.values()) URL.revokeObjectURL(url)
      cacheRef.current.clear()
    }
  }, [])

  const stop = useCallback(() => {
    requestRef.current += 1
    setLoading(false)
    setSpeaking(false)
    const audio = audioRef.current
    if (audio) {
      audio.pause()
      audio.currentTime = 0
    }
  }, [])

  const speak = useCallback(
    async (text: string): Promise<boolean> => {
      const content = text.trim()
      if (!content) return false

      const requestId = requestRef.current + 1
      requestRef.current = requestId
      setError(null)
      setBlocked(false)
      setLoading(false)
      setSpeaking(false)
      const currentAudio = audioRef.current
      if (currentAudio) {
        currentAudio.pause()
        currentAudio.currentTime = 0
      }

      if (USE_MOCKS || !interviewId) {
        if (fallback?.(content)) return true
        setError(
          'A voz não está disponível neste navegador. Você pode responder por texto.',
        )
        return false
      }

      const key = `${interviewId}:${content}`
      let url = cacheRef.current.get(key)
      if (!url) {
        setLoading(true)
        try {
          const blob = await backend.speakQuestion(interviewId)
          if (!mountedRef.current || requestRef.current !== requestId)
            return false
          url = URL.createObjectURL(blob)
          cacheRef.current.set(key, url)
        } catch (requestError) {
          if (!mountedRef.current || requestRef.current !== requestId)
            return false
          const usedFallback = fallback?.(content) ?? false
          if (!usedFallback) setError(describeError(requestError))
          return false
        } finally {
          if (mountedRef.current && requestRef.current === requestId)
            setLoading(false)
        }
      }

      if (!mountedRef.current || requestRef.current !== requestId) return false

      const audio = audioRef.current ?? new Audio()
      audioRef.current = audio
      audio.onended = () => {
        if (requestRef.current === requestId) setSpeaking(false)
      }
      audio.onerror = () => {
        if (requestRef.current === requestId) {
          setSpeaking(false)
          setError('Não foi possível reproduzir o áudio da pergunta.')
        }
      }
      audio.src = url
      audio.preload = 'auto'

      try {
        await audio.play()
        if (!mountedRef.current || requestRef.current !== requestId)
          return false
        setSpeaking(true)
        return true
      } catch (playError) {
        if (!mountedRef.current || requestRef.current !== requestId)
          return false
        if ((playError as Error).name === 'NotAllowedError') {
          setBlocked(true)
          setError(
            'O navegador bloqueou o áudio. Clique em “Ouvir pergunta” para liberar o som.',
          )
        } else {
          setError('Não foi possível reproduzir o áudio da pergunta.')
        }
        return false
      }
    },
    [fallback, interviewId],
  )

  return { loading, speaking, blocked, error, speak, stop }
}
