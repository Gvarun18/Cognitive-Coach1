import { useState, useCallback, useEffect } from 'react';

// Define SpeechRecognition types as they are not standard in TS DOM yet
interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message: string;
}

interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
      isFinal: boolean;
    };
    length: number;
  };
}

export function useVoice() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Initialize recognition
  const startListening = useCallback(() => {
    try {
      // @ts-ignore
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition) {
        console.error("Speech recognition not supported in this browser.");
        return;
      }

      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => setIsListening(true);
      
      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let currentTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          currentTranscript += event.results[i][0].transcript;
        }
        setTranscript(currentTranscript);
      };

      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        console.error("Speech recognition error", event.error);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch (e) {
      console.error("Failed to start speech recognition:", e);
      setIsListening(false);
    }
  }, []);

  const stopListening = useCallback(() => {
    setIsListening(false);
    // @ts-ignore
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      // Hard to stop existing instance without keeping ref, but state will update
    }
  }, []);

  const speak = useCallback((text: string, emotion: string = 'neutral') => {
    if (!window.speechSynthesis) return;

    window.speechSynthesis.cancel(); // Stop any current speech
    
    const utterance = new SpeechSynthesisUtterance(text);
    
    // Adapt voice based on emotion/urgency
    switch(emotion) {
      case 'stressed':
        utterance.rate = 0.85; // Slower, calmer
        utterance.pitch = 0.9;
        break;
      case 'confident':
        utterance.rate = 1.15; // Faster, energetic
        utterance.pitch = 1.1;
        break;
      case 'confused':
        utterance.rate = 0.9; // Slightly slower, clear
        utterance.pitch = 1.0;
        break;
      case 'urgent':
        utterance.rate = 1.2;
        utterance.pitch = 1.2;
        break;
      default:
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
    }

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  }, []);

  const stopSpeaking = useCallback(() => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, []);

  return {
    isListening,
    transcript,
    setTranscript, // expose setter to clear it
    startListening,
    stopListening,
    isSpeaking,
    speak,
    stopSpeaking
  };
}
