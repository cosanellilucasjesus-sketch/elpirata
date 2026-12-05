import { useState, useRef, useCallback, useEffect } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstanceLike extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: ((ev: Event) => void) | null;
  onend: ((ev: Event) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
}

type SpeechRecognitionConstructorLike = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructorLike | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructorLike;
    webkitSpeechRecognition?: SpeechRecognitionConstructorLike;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

interface UseVoiceSearchOptions {
  lang?: string;
  onInterimResult?: (transcript: string) => void;
  onFinalResult?: (transcript: string) => void;
  onError?: (message: string) => void;
}

export function useVoiceSearch({
  lang = 'es-AR',
  onInterimResult,
  onFinalResult,
  onError,
}: UseVoiceSearchOptions = {}) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported] = useState<boolean>(() =>
    Boolean(getSpeechRecognitionConstructor())
  );
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const callbacksRef = useRef({ onInterimResult, onFinalResult, onError });

  useEffect(() => {
    callbacksRef.current = { onInterimResult, onFinalResult, onError };
  }, [onInterimResult, onFinalResult, onError]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already stopped
      }
    }
    setIsListening(false);
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
        recognitionRef.current = null;
      }
    };
  }, []);

  const startListening = useCallback(() => {
    const SpeechRecognitionCtor = getSpeechRecognitionConstructor();
    if (!SpeechRecognitionCtor) {
      callbacksRef.current.onError?.(
        'Tu navegador no admite búsqueda por voz (Web Speech API).'
      );
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
      recognitionRef.current = null;
    }

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = lang;
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      let latestTranscript = '';
      let emittedFinal = false;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let interim = '';
        let finalText = '';

        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0]?.transcript || '';
          if (result.isFinal) {
            finalText += text;
          } else {
            interim += text;
          }
        }

        const combined = (finalText || interim).trim().replace(/[.。]+$/, '');
        latestTranscript = combined;

        if (finalText.trim()) {
          emittedFinal = true;
          callbacksRef.current.onFinalResult?.(combined);
          try {
            recognition.stop();
          } catch {}
        } else if (combined) {
          callbacksRef.current.onInterimResult?.(combined);
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        setIsListening(false);
        const code = event.error;
        if (code === 'aborted') return;
        const messageMap: Record<string, string> = {
          'not-allowed':
            'Permiso de micrófono denegado. Habilitalo en el navegador para buscar por voz.',
          'service-not-allowed':
            'El servicio de reconocimiento de voz no está habilitado en este navegador.',
          'no-speech': 'No se detectó voz. Intentá hablar más cerca del micrófono.',
          'audio-capture': 'No se encontró ningún micrófono disponible.',
          network: 'Se requiere conexión a internet para el reconocimiento de voz.',
        };
        callbacksRef.current.onError?.(
          messageMap[code] || 'No se pudo completar la búsqueda por voz.'
        );
      };

      recognition.onend = () => {
        setIsListening(false);
        if (!emittedFinal && latestTranscript) {
          callbacksRef.current.onFinalResult?.(latestTranscript);
        }
        if (recognitionRef.current === recognition) {
          recognitionRef.current = null;
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      callbacksRef.current.onError?.(
        'No se pudo iniciar el micrófono. Verificá los permisos del navegador.'
      );
    }
  }, [lang]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  return {
    isSupported,
    isListening,
    startListening,
    stopListening,
    toggleListening,
  };
}
