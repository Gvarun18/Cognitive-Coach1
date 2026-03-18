import { useState, useCallback, useRef, useEffect } from 'react';

export type ConvState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'interrupted';

export interface ConvMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  emotion?: string;
  tone?: string;
  timestamp: number;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: ((e: Event) => void) | null;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: ((e: Event) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

const VOICE_TONES: Record<string, { rate: number; pitch: number; volume: number }> = {
  calm_slow: { rate: 0.82, pitch: 0.88, volume: 0.9 },
  energetic_fast: { rate: 1.18, pitch: 1.12, volume: 1.0 },
  simplified_reassuring: { rate: 0.88, pitch: 1.0, volume: 0.95 },
  empathetic: { rate: 0.9, pitch: 0.95, volume: 0.9 },
  urgent: { rate: 1.25, pitch: 1.2, volume: 1.0 },
  neutral: { rate: 1.0, pitch: 1.0, volume: 1.0 },
  confident: { rate: 1.1, pitch: 1.05, volume: 1.0 },
};

export function useConversation(userName: string = 'Student') {
  const [state, setState] = useState<ConvState>('idle');
  const [messages, setMessages] = useState<ConvMessage[]>([]);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [currentSpeech, setCurrentSpeech] = useState('');
  const [isActive, setIsActive] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const stateRef = useRef<ConvState>('idle');
  const pendingTextRef = useRef('');
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeRef = useRef(false);

  // Keep stateRef in sync
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const speak = useCallback((text: string, tone: string = 'neutral', onDone?: () => void) => {
    if (!window.speechSynthesis) { onDone?.(); return; }
    window.speechSynthesis.cancel();
    setCurrentSpeech(text);
    setState('speaking');

    const utterance = new SpeechSynthesisUtterance(text);
    const t = VOICE_TONES[tone] || VOICE_TONES.neutral;
    utterance.rate = t.rate;
    utterance.pitch = t.pitch;
    utterance.volume = t.volume;

    // Pick a voice
    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find(v =>
      v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Alex')
    ) || voices[0];
    if (preferred) utterance.voice = preferred;

    utterance.onend = () => {
      setCurrentSpeech('');
      if (activeRef.current) {
        setState('listening');
      } else {
        setState('idle');
      }
      onDone?.();
    };

    utterance.onerror = () => {
      setCurrentSpeech('');
      if (activeRef.current) setState('listening');
      else setState('idle');
      onDone?.();
    };

    window.speechSynthesis.speak(utterance);
  }, []);

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis.cancel();
    setCurrentSpeech('');
  }, []);

  const addMessage = useCallback((msg: Omit<ConvMessage, 'id' | 'timestamp'>) => {
    const full: ConvMessage = {
      ...msg,
      id: Math.random().toString(36).slice(2),
      timestamp: Date.now(),
    };
    setMessages(prev => [...prev, full]);
    return full;
  }, []);

  const sendToAPI = useCallback(async (userText: string, convHistory: ConvMessage[]) => {
    setState('thinking');
    setInterimTranscript('');

    // Build context from recent history
    const recentHistory = convHistory.slice(-8).map(m => ({
      role: m.role,
      content: m.content,
    }));

    try {
      const res = await fetch('/api/chat/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          mode: 'conversational',
          conversationHistory: recentHistory,
          userName,
        }),
      });

      if (!res.ok) throw new Error('API error');
      const data = await res.json();
      const response: string = data.response;
      const tone: string = data.voiceTone || 'neutral';
      const emotion: string = data.detectedEmotion || 'neutral';

      addMessage({ role: 'assistant', content: response, emotion, tone });

      if (activeRef.current) {
        speak(response, tone);
      }
    } catch (err) {
      const fallback = "I'm here. Tell me more — I'm listening.";
      addMessage({ role: 'assistant', content: fallback, emotion: 'neutral', tone: 'calm_slow' });
      if (activeRef.current) speak(fallback, 'calm_slow');
    }
  }, [speak, addMessage, userName]);

  const startRecognition = useCallback(() => {
    // @ts-ignore
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;

    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch {}
    }

    const rec: SpeechRecognitionInstance = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';
    recognitionRef.current = rec;

    rec.onstart = () => {
      setState('listening');
    };

    rec.onresult = (event: any) => {
      // If in thinking state, ignore interim but keep listening
      let interim = '';
      let finalText = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalText += t;
        } else {
          interim += t;
        }
      }

      setInterimTranscript(interim || finalText);

      // If AI is speaking and user speaks → INTERRUPT
      if (stateRef.current === 'speaking' && (interim.length > 3 || finalText.length > 0)) {
        window.speechSynthesis.cancel();
        setCurrentSpeech('');
        setState('interrupted');
      }

      if (finalText.trim()) {
        // Clear silence timer
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        pendingTextRef.current = finalText.trim();
        setInterimTranscript('');

        // Add user message
        const userMsg: ConvMessage = {
          id: Math.random().toString(36).slice(2),
          role: 'user',
          content: finalText.trim(),
          timestamp: Date.now(),
        };
        setMessages(prev => {
          sendToAPI(finalText.trim(), [...prev, userMsg]);
          return [...prev, userMsg];
        });
      }
    };

    rec.onerror = (e: any) => {
      console.error('Speech recognition error:', e.error);
      if (e.error === 'no-speech') {
        // Restart if still active
        if (activeRef.current) {
          setTimeout(() => { if (activeRef.current) startRecognition(); }, 300);
        }
      } else if (e.error !== 'aborted') {
        if (activeRef.current) {
          setTimeout(() => { if (activeRef.current) startRecognition(); }, 1000);
        }
      }
    };

    rec.onend = () => {
      // Restart if still active
      if (activeRef.current) {
        setTimeout(() => { if (activeRef.current) startRecognition(); }, 200);
      }
    };

    try {
      rec.start();
    } catch (e) {
      console.error('Failed to start recognition:', e);
    }
  }, [sendToAPI]);

  const startConversation = useCallback(() => {
    activeRef.current = true;
    setIsActive(true);
    setMessages([]);
    setState('listening');
    startRecognition();

    // Greet the user
    setTimeout(() => {
      if (!activeRef.current) return;
      const greeting = `Hey ${userName}! I'm Synaptica. I'm listening — what's on your mind? We can talk about anything: study help, planning your day, or just how you're feeling.`;
      const gMsg: ConvMessage = {
        id: 'greeting',
        role: 'assistant',
        content: greeting,
        emotion: 'confident',
        tone: 'energetic_fast',
        timestamp: Date.now(),
      };
      setMessages([gMsg]);
      speak(greeting, 'energetic_fast');
    }, 600);
  }, [startRecognition, speak, userName]);

  const stopConversation = useCallback(() => {
    activeRef.current = false;
    setIsActive(false);
    setState('idle');
    setInterimTranscript('');
    setCurrentSpeech('');
    window.speechSynthesis.cancel();
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch {}
      recognitionRef.current = null;
    }
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
  }, []);

  const interruptAndRedirect = useCallback((newText: string) => {
    window.speechSynthesis.cancel();
    setCurrentSpeech('');
    setState('thinking');
    setMessages(prev => {
      const userMsg: ConvMessage = {
        id: Math.random().toString(36).slice(2),
        role: 'user',
        content: newText,
        timestamp: Date.now(),
      };
      sendToAPI(newText, [...prev, userMsg]);
      return [...prev, userMsg];
    });
  }, [sendToAPI]);

  // Cleanup
  useEffect(() => {
    return () => {
      activeRef.current = false;
      if (recognitionRef.current) try { recognitionRef.current.abort(); } catch {}
      window.speechSynthesis.cancel();
    };
  }, []);

  return {
    state,
    messages,
    interimTranscript,
    currentSpeech,
    isActive,
    startConversation,
    stopConversation,
    interruptAndRedirect,
    speak,
    stopSpeaking,
  };
}
