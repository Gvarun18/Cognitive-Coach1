import { useState, useRef, useEffect } from "react";
import { useSendChatMessage, useGetChatHistory, useGetSubjects, getGetChatHistoryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { useVoice } from "@/hooks/use-voice";
import { Mic, Send, Square, Activity, Brain, Volume2, VolumeX, BookOpen, Zap } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

type Mode = "socratic" | "explain" | "quiz" | "chat";
type Emotion = "stressed" | "confident" | "confused" | "frustrated" | "neutral";

const modeLabels: Record<Mode, string> = {
  socratic: "🧠 Socratic (Guide Me)",
  explain: "📖 Explain It",
  quiz: "❓ Quiz Me",
  chat: "💬 Free Chat",
};

const emotionLabels: Record<Emotion, string> = {
  stressed: "😰 Stressed",
  confident: "😊 Confident",
  confused: "😕 Confused",
  frustrated: "😤 Frustrated",
  neutral: "😐 Neutral",
};

const emotionColors: Record<string, string> = {
  stressed: "text-orange-400 border-orange-500/30 bg-orange-500/10",
  confident: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  confused: "text-yellow-400 border-yellow-500/30 bg-yellow-500/10",
  frustrated: "text-red-400 border-red-500/30 bg-red-500/10",
  neutral: "text-primary border-primary/30 bg-primary/10",
};

export default function Chat() {
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<Mode>("socratic");
  const [emotionOverride, setEmotionOverride] = useState<Emotion | "">("");
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | undefined>(undefined);
  const [lastDetectedEmotion, setLastDetectedEmotion] = useState<string>("neutral");

  const queryClient = useQueryClient();
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: history = [] } = useGetChatHistory({ limit: 100 });
  const { data: subjects = [] } = useGetSubjects();

  const { mutate: sendMessage, isPending } = useSendChatMessage({
    mutation: {
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: getGetChatHistoryQueryKey() });
        if (data.detectedEmotion) setLastDetectedEmotion(data.detectedEmotion);
        speak(data.response, data.voiceTone);
      }
    }
  });

  const { isListening, transcript, setTranscript, startListening, stopListening, speak, isSpeaking, stopSpeaking } = useVoice();

  useEffect(() => {
    if (transcript) setInput(transcript);
  }, [transcript]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history, isPending]);

  const handleSend = () => {
    if (!input.trim() || isPending) return;
    sendMessage({
      data: {
        message: input.trim(),
        mode,
        emotionState: emotionOverride || undefined,
        subjectId: selectedSubjectId,
      }
    });
    setInput("");
    setTranscript("");
    if (isListening) stopListening();
  };

  const handleMicToggle = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  return (
    <Layout>
      <div className="flex flex-col h-[calc(100vh-6rem)]">
        {/* Header with controls */}
        <div className="mb-4 space-y-3">
          <div className="flex justify-between items-center glass-panel p-4 rounded-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/20 border border-primary/50 flex items-center justify-center">
                <Brain className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-display font-bold">Socratic Study Mode</h2>
                <p className="text-sm text-muted-foreground">Guiding you to the answer, never giving it directly.</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Emotion indicator */}
              <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-bold uppercase tracking-wider ${emotionColors[lastDetectedEmotion] || emotionColors.neutral}`}>
                <Activity className="w-3 h-3 animate-pulse" />
                {lastDetectedEmotion}
              </div>

              {/* Speaker toggle */}
              <button
                onClick={isSpeaking ? stopSpeaking : undefined}
                className={`p-2 rounded-full border ${isSpeaking ? 'bg-secondary/20 text-secondary border-secondary/50 animate-pulse' : 'bg-white/5 text-muted-foreground border-white/10'}`}
                title={isSpeaking ? 'Stop speaking' : 'Auto-speak responses'}
              >
                {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Mode + Subject bar */}
          <div className="flex gap-3 flex-wrap">
            {/* Mode selector */}
            <div className="flex gap-1 p-1 glass-panel rounded-xl">
              {(Object.keys(modeLabels) as Mode[]).map(m => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${mode === m ? 'bg-primary text-primary-foreground shadow-[0_0_10px_rgba(0,255,255,0.3)]' : 'text-muted-foreground hover:text-white hover:bg-white/5'}`}
                >
                  {modeLabels[m]}
                </button>
              ))}
            </div>

            {/* Subject selector */}
            {subjects.length > 0 && (
              <div className="flex gap-1 p-1 glass-panel rounded-xl">
                <button
                  onClick={() => setSelectedSubjectId(undefined)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${!selectedSubjectId ? 'bg-white/10 text-white' : 'text-muted-foreground hover:text-white'}`}
                >
                  All Subjects
                </button>
                {subjects.map(s => (
                  <button
                    key={s.id}
                    onClick={() => setSelectedSubjectId(s.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${selectedSubjectId === s.id ? 'bg-secondary/20 text-secondary border border-secondary/30' : 'text-muted-foreground hover:text-white hover:bg-white/5'}`}
                  >
                    {s.emoji || '📚'} {s.name}
                  </button>
                ))}
              </div>
            )}

            {/* Emotion override */}
            <select
              value={emotionOverride}
              onChange={e => setEmotionOverride(e.target.value as Emotion | "")}
              className="bg-black/40 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-primary/50 appearance-none"
            >
              <option value="">Auto-detect emotion</option>
              {(Object.keys(emotionLabels) as Emotion[]).map(e => (
                <option key={e} value={e}>{emotionLabels[e]}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto pr-2 space-y-4 no-scrollbar mb-4">
          {history.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
              <Brain className="w-16 h-16 mb-4 opacity-20" />
              <h3 className="text-xl font-medium text-white mb-2">Start a conversation</h3>
              <p className="max-w-md text-sm">Ask Synaptica anything. In Socratic mode, it will guide you with questions — never just give the answer.</p>
              <div className="mt-4 flex flex-wrap gap-2 justify-center max-w-md">
                {[
                  "Explain Newton's laws to me",
                  "I'm stuck on quadratic equations",
                  "Quiz me on photosynthesis",
                  "Help me understand recursion"
                ].map(q => (
                  <button key={q} onClick={() => setInput(q)}
                    className="text-xs px-3 py-1.5 rounded-full bg-white/5 border border-white/10 hover:border-primary/30 hover:text-primary transition-all">
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          <AnimatePresence initial={false}>
            {history.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[80%] p-4 rounded-2xl relative ${msg.role === 'user'
                  ? 'bg-primary/20 border border-primary/30 rounded-tr-sm'
                  : 'glass-panel rounded-tl-sm'
                  }`}>
                  {msg.role === 'assistant' && msg.emotionState && (
                    <div className={`absolute -top-3 -left-2 px-2 py-0.5 rounded text-[10px] uppercase tracking-wider font-bold border backdrop-blur-md ${emotionColors[msg.emotionState] || emotionColors.neutral}`}>
                      Detected: {msg.emotionState}
                    </div>
                  )}
                  <p className="leading-relaxed whitespace-pre-wrap text-sm">{msg.content}</p>
                  {msg.role === 'assistant' && (
                    <button
                      onClick={() => speak(msg.content, msg.voiceTone || 'neutral')}
                      className="mt-2 text-[10px] text-muted-foreground hover:text-primary flex items-center gap-1 transition-colors"
                    >
                      <Volume2 className="w-3 h-3" /> Hear this
                    </button>
                  )}
                </div>
              </motion.div>
            ))}

            {isPending && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
                <div className="glass-panel p-4 rounded-2xl rounded-tl-sm flex items-center gap-2">
                  <Zap className="w-4 h-4 text-primary animate-pulse" />
                  <span className="text-sm text-muted-foreground">Synaptica is thinking...</span>
                  <div className="flex gap-1">
                    {[0, 150, 300].map(d => (
                      <div key={d} className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: `${d}ms` }} />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div ref={bottomRef} />
        </div>

        {/* Input Area */}
        <div className="shrink-0">
          {isSpeaking && (
            <div className="mb-2 flex items-center justify-center gap-2 text-xs text-primary/70">
              <VolumeIndicator />
              Synaptica is speaking...
              <button onClick={stopSpeaking} className="underline hover:text-primary">Stop</button>
            </div>
          )}

          <div className="glass-panel p-2 rounded-2xl flex items-end gap-2">
            <button
              onClick={handleMicToggle}
              title={isListening ? "Stop listening" : "Start voice input"}
              className={`p-3.5 rounded-xl shrink-0 transition-all ${isListening
                ? 'bg-destructive/20 text-destructive border border-destructive/50 shadow-[0_0_20px_rgba(255,0,0,0.3)] animate-pulse'
                : 'bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-white border border-transparent'
                }`}
            >
              {isListening ? <Square className="w-5 h-5 fill-current" /> : <Mic className="w-5 h-5" />}
            </button>

            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
              }}
              placeholder={isListening ? "Listening... speak your question..." : "Ask a question or explain your reasoning... (Enter to send)"}
              rows={2}
              className="flex-1 bg-transparent border-none focus:ring-0 resize-none max-h-32 p-3 text-white placeholder:text-muted-foreground text-sm"
            />

            <button
              onClick={handleSend}
              disabled={!input.trim() || isPending}
              title="Send message"
              className="p-3.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-[0_0_15px_rgba(0,255,255,0.4)] transition-all shrink-0 disabled:opacity-50 disabled:hover:shadow-none"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
}

function VolumeIndicator() {
  return (
    <div className="flex items-end gap-0.5 h-3">
      {[1, 2, 3, 4].map(i => (
        <motion.div
          key={i}
          className="w-1 bg-primary rounded-t-sm"
          animate={{ height: ['20%', '100%', '20%'] }}
          transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.1 }}
        />
      ))}
    </div>
  );
}
