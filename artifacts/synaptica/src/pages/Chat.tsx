import { useState, useRef, useEffect, useCallback } from "react";
import { useSendChatMessage, useGetChatHistory, getGetChatHistoryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { useConversation } from "@/hooks/use-conversation";
import { useAuth } from "@workspace/replit-auth-web";
import {
  Mic, MicOff, Send, Phone, PhoneOff, Volume2, VolumeX,
  Brain, MessageSquare, Zap, BookOpen, HelpCircle,
  ChevronRight, Sparkles, Radio
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

type TabMode = "converse" | "socratic" | "explain" | "quiz" | "free";

const tabs: { id: TabMode; icon: React.ElementType; label: string; desc: string; color: string }[] = [
  { id: "converse", icon: Radio, label: "Live Converse", desc: "Real-time interruptible voice AI", color: "from-cyan-500 to-blue-500" },
  { id: "socratic", icon: Brain, label: "Socratic", desc: "Guide me to the answer", color: "from-purple-500 to-pink-500" },
  { id: "explain", icon: BookOpen, label: "Explain It", desc: "Break it down simply", color: "from-amber-500 to-orange-500" },
  { id: "quiz", icon: HelpCircle, label: "Quiz Me", desc: "Test my knowledge", color: "from-green-500 to-emerald-500" },
  { id: "free", icon: MessageSquare, label: "Free Chat", desc: "Casual conversation", color: "from-pink-500 to-rose-500" },
];

const PROMPT_SUGGESTIONS: Record<TabMode, string[]> = {
  converse: [
    "Let's talk about what I'm studying today",
    "I need help with my homework",
    "Can you quiz me on chemistry?",
    "I'm feeling overwhelmed with exams",
  ],
  socratic: [
    "Help me understand recursion in programming",
    "I'm stuck on calculus derivatives",
    "Explain the causes of World War 1",
    "What is quantum entanglement?",
  ],
  explain: [
    "Explain photosynthesis to me",
    "What is Newton's third law?",
    "How does compound interest work?",
    "Explain DNA replication",
  ],
  quiz: [
    "Quiz me on the periodic table",
    "Test me on world capitals",
    "Quiz me on calculus formulas",
    "Ask me about Python syntax",
  ],
  free: [
    "I need study motivation",
    "What's the best way to study?",
    "Help me plan my study schedule",
    "I'm nervous about my exam tomorrow",
  ],
};

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  emotion?: string;
  voiceTone?: string;
  timestamp: number;
}

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 px-4 py-3">
      {[0, 1, 2].map(i => (
        <motion.div
          key={i}
          className="w-2 h-2 rounded-full bg-primary/60"
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 0.6, delay: i * 0.15, repeat: Infinity }}
        />
      ))}
    </div>
  );
}

function WaveformOrb({ state }: { state: "idle" | "listening" | "thinking" | "speaking" | "interrupted" }) {
  const orbColor = {
    idle: "from-gray-600 to-gray-700",
    listening: "from-cyan-500 to-blue-600",
    thinking: "from-purple-500 to-pink-600",
    speaking: "from-emerald-500 to-teal-600",
    interrupted: "from-orange-500 to-red-500",
  }[state];

  const pulseScale = state === "idle" ? [1, 1, 1] : [1, 1.12, 1];
  const glowColor = {
    idle: "rgba(100,100,100,0.2)",
    listening: "rgba(0,255,255,0.4)",
    thinking: "rgba(167,100,250,0.4)",
    speaking: "rgba(0,200,150,0.4)",
    interrupted: "rgba(255,150,0,0.4)",
  }[state];

  const label = {
    idle: "Ready",
    listening: "Listening...",
    thinking: "Thinking...",
    speaking: "Speaking...",
    interrupted: "Interrupted",
  }[state];

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative">
        {/* Outer rings */}
        {state !== "idle" && (
          <>
            <motion.div
              className="absolute inset-0 rounded-full border border-primary/20"
              animate={{ scale: [1, 1.8, 1], opacity: [0.6, 0, 0.6] }}
              transition={{ duration: 2, repeat: Infinity }}
              style={{ margin: "-20px" }}
            />
            <motion.div
              className="absolute inset-0 rounded-full border border-primary/15"
              animate={{ scale: [1, 2.2, 1], opacity: [0.4, 0, 0.4] }}
              transition={{ duration: 2.5, repeat: Infinity, delay: 0.3 }}
              style={{ margin: "-30px" }}
            />
          </>
        )}
        <motion.div
          className={`w-32 h-32 rounded-full bg-gradient-to-br ${orbColor} flex items-center justify-center`}
          animate={{ scale: pulseScale }}
          transition={{ duration: 1.5, repeat: Infinity }}
          style={{ boxShadow: `0 0 60px ${glowColor}` }}
        >
          {/* Inner waveform bars */}
          <div className="flex items-center gap-1">
            {[0, 1, 2, 3, 4].map(i => (
              <motion.div
                key={i}
                className="w-1.5 rounded-full bg-white/80"
                animate={state !== "idle" ? {
                  height: [8, Math.random() * 32 + 12, 8],
                } : { height: 8 }}
                transition={{ duration: 0.4 + i * 0.1, repeat: Infinity, delay: i * 0.08 }}
              />
            ))}
          </div>
        </motion.div>
      </div>
      <motion.p
        key={state}
        initial={{ opacity: 0, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-sm font-medium text-muted-foreground"
      >
        {label}
      </motion.p>
    </div>
  );
}

export default function Chat() {
  const [activeTab, setActiveTab] = useState<TabMode>("converse");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMicOn, setIsMicOn] = useState(false);
  const [conversationHistory, setConversationHistory] = useState<Array<{role: string; content: string}>>([]);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const userName = user?.firstName || user?.email?.split("@")[0] || "Student";

  const {
    state: convState,
    messages: convMessages,
    interimTranscript,
    currentSpeech,
    isActive,
    startConversation,
    stopConversation,
  } = useConversation(userName);

  const { mutate: sendMessage } = useSendChatMessage({
    mutation: {
      onSuccess: (data) => {
        const aiMsg: ChatMessage = {
          id: Math.random().toString(36).slice(2),
          role: "assistant",
          content: data.response,
          emotion: data.detectedEmotion ?? undefined,
          voiceTone: data.voiceTone ?? undefined,
          timestamp: Date.now(),
        };
        setMessages(prev => [...prev, aiMsg]);
        setConversationHistory(prev => [...prev, { role: "assistant", content: data.response }]);
        setIsTyping(false);

        // Speak the response
        if (data.voiceTone) {
          speakText(data.response, data.voiceTone);
        }
      },
      onError: () => setIsTyping(false),
    },
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, convMessages, interimTranscript]);

  const speakText = useCallback((text: string, tone: string = "neutral") => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(true);
    const u = new SpeechSynthesisUtterance(text);
    const tones: Record<string, { rate: number; pitch: number }> = {
      calm_slow: { rate: 0.85, pitch: 0.9 },
      energetic_fast: { rate: 1.15, pitch: 1.1 },
      simplified_reassuring: { rate: 0.9, pitch: 1.0 },
      empathetic: { rate: 0.9, pitch: 0.95 },
      neutral: { rate: 1.0, pitch: 1.0 },
    };
    const t = tones[tone] || tones.neutral;
    u.rate = t.rate;
    u.pitch = t.pitch;
    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find(v => v.name.includes("Google") || v.name.includes("Samantha")) || voices[0];
    if (preferred) u.voice = preferred;
    u.onend = () => setIsSpeaking(false);
    u.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(u);
  }, []);

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, []);

  const handleSend = useCallback((text?: string) => {
    const msg = (text ?? input).trim();
    if (!msg) return;

    const userMsg: ChatMessage = {
      id: Math.random().toString(36).slice(2),
      role: "user",
      content: msg,
      timestamp: Date.now(),
    };
    setMessages(prev => [...prev, userMsg]);
    setConversationHistory(prev => [...prev, { role: "user", content: msg }]);
    setInput("");
    setIsTyping(true);

    // Stop any current speech
    window.speechSynthesis.cancel();
    setIsSpeaking(false);

    sendMessage({
      body: {
        message: msg,
        mode: activeTab === "free" ? "free" : activeTab,
        conversationHistory,
      } as any,
    });
  }, [input, activeTab, conversationHistory, sendMessage]);

  const toggleMic = useCallback(() => {
    if (isMicOn) {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      setIsMicOn(false);
      return;
    }
    // @ts-ignore
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert("Speech recognition not supported in this browser."); return; }

    const rec = new SR();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = "en-US";

    rec.onresult = (e: any) => {
      const transcript = e.results[0][0].transcript;
      setInput(transcript);
      setIsMicOn(false);
      recognitionRef.current = null;
    };
    rec.onerror = () => { setIsMicOn(false); recognitionRef.current = null; };
    rec.onend = () => setIsMicOn(false);

    recognitionRef.current = rec;
    rec.start();
    setIsMicOn(true);
  }, [isMicOn]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const clearChat = () => {
    setMessages([]);
    setConversationHistory([]);
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  };

  const displayMessages = activeTab === "converse" ? convMessages : messages;
  const showPrompts = displayMessages.length === 0;

  return (
    <Layout>
      <div className="flex flex-col h-[calc(100vh-8rem)] max-w-4xl mx-auto">
        {/* Tab selector */}
        <div className="flex gap-1.5 mb-4 overflow-x-auto no-scrollbar pb-1">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <motion.button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id); clearChat(); }}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-medium whitespace-nowrap transition-all ${
                  isActive
                    ? "border-white/20 bg-white/8 text-white"
                    : "border-white/5 bg-white/2 text-muted-foreground hover:text-white hover:border-white/10"
                }`}
              >
                <div className={`w-5 h-5 rounded-lg bg-gradient-to-br ${tab.color} flex items-center justify-center`}>
                  <Icon className="w-3 h-3 text-white" />
                </div>
                {tab.label}
                {isActive && <span className="text-muted-foreground hidden sm:block">· {tab.desc}</span>}
              </motion.button>
            );
          })}
        </div>

        {/* CONVERSE MODE - Full screen orb experience */}
        {activeTab === "converse" ? (
          <div className="flex-1 flex flex-col">
            <div className="flex-1 rounded-2xl border border-white/8 bg-black/30 backdrop-blur-sm overflow-hidden flex flex-col">
              {/* Orb and status */}
              <div className="flex flex-col items-center justify-center py-8 border-b border-white/5">
                <WaveformOrb state={convState} />
                {interimTranscript && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="mt-4 text-sm text-muted-foreground italic max-w-sm text-center px-4"
                  >
                    "{interimTranscript}"
                  </motion.p>
                )}
                {currentSpeech && (
                  <motion.div
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-3 max-w-md mx-auto px-6 py-3 rounded-xl bg-white/5 border border-white/8 text-sm text-center text-foreground"
                  >
                    {currentSpeech}
                  </motion.div>
                )}
              </div>

              {/* Conversation transcript */}
              <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-3">
                {convMessages.length === 0 && !isActive && (
                  <div className="flex flex-col items-center justify-center h-full text-center py-8">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border border-white/10 flex items-center justify-center mb-4">
                      <Radio className="w-8 h-8 text-cyan-400" />
                    </div>
                    <h3 className="font-semibold text-lg mb-2">Live Conversation Mode</h3>
                    <p className="text-muted-foreground text-sm max-w-sm">
                      Just like talking to a person — interrupt anytime, change topics, ask follow-ups.
                      Synaptica listens even while speaking.
                    </p>
                    <div className="grid grid-cols-2 gap-2 mt-6 max-w-sm">
                      {PROMPT_SUGGESTIONS.converse.map(s => (
                        <div key={s} className="text-xs text-muted-foreground/60 border border-white/5 rounded-lg p-2 text-center">
                          "{s}"
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {convMessages.map(msg => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-primary/15 border border-primary/25 text-white rounded-tr-sm"
                        : "bg-white/5 border border-white/10 text-foreground rounded-tl-sm"
                    }`}>
                      {msg.content}
                    </div>
                  </motion.div>
                ))}
                <div ref={bottomRef} />
              </div>

              {/* Controls */}
              <div className="p-4 border-t border-white/5 flex items-center justify-center gap-4">
                {!isActive ? (
                  <motion.button
                    onClick={startConversation}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="flex items-center gap-3 px-8 py-4 rounded-2xl font-semibold text-sm"
                    style={{
                      background: 'linear-gradient(135deg, rgba(0,200,220,0.9), rgba(0,100,200,0.9))',
                      boxShadow: '0 0 40px rgba(0,200,255,0.3)',
                    }}
                  >
                    <Phone className="w-5 h-5" />
                    Start Conversation
                  </motion.button>
                ) : (
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-muted-foreground">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      Live · Say anything to interrupt
                    </div>
                    <motion.button
                      onClick={stopConversation}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="flex items-center gap-2 px-6 py-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 text-sm font-medium"
                    >
                      <PhoneOff className="w-4 h-4" />
                      End Call
                    </motion.button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* SOCRATIC / EXPLAIN / QUIZ / FREE CHAT MODES */
          <div className="flex-1 flex flex-col min-h-0">
            {/* Messages area */}
            <div className="flex-1 rounded-t-2xl border border-white/8 bg-black/30 backdrop-blur-sm overflow-y-auto no-scrollbar p-4 space-y-4">
              {showPrompts && (
                <div className="flex flex-col items-center justify-center h-full text-center py-12">
                  <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${tabs.find(t => t.id === activeTab)?.color}/20 border border-white/10 flex items-center justify-center mb-4`}>
                    {(() => { const Icon = tabs.find(t => t.id === activeTab)!.icon; return <Icon className="w-8 h-8 text-white/70" />; })()}
                  </div>
                  <h3 className="font-semibold text-lg mb-1">{tabs.find(t => t.id === activeTab)?.label}</h3>
                  <p className="text-muted-foreground text-sm mb-6 max-w-sm">{tabs.find(t => t.id === activeTab)?.desc}</p>
                  <div className="grid grid-cols-2 gap-2 max-w-lg">
                    {PROMPT_SUGGESTIONS[activeTab].map(s => (
                      <motion.button
                        key={s}
                        onClick={() => handleSend(s)}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="text-xs text-left text-muted-foreground border border-white/8 rounded-xl p-3 hover:border-white/20 hover:text-foreground hover:bg-white/3 transition-all flex items-center gap-2 group"
                      >
                        <ChevronRight className="w-3 h-3 opacity-0 group-hover:opacity-100 text-primary transition-opacity shrink-0" />
                        {s}
                      </motion.button>
                    ))}
                  </div>
                </div>
              )}

              <AnimatePresence>
                {messages.map(msg => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    {msg.role === "assistant" && (
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center mr-2 mt-1 shrink-0 shadow-[0_0_15px_rgba(0,255,255,0.3)]">
                        <Sparkles className="w-3.5 h-3.5 text-white" />
                      </div>
                    )}
                    <div className={`max-w-[75%] ${msg.role === "user" ? "" : "flex flex-col gap-2"}`}>
                      <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "bg-primary/15 border border-primary/25 text-white rounded-tr-sm"
                          : "bg-white/5 border border-white/10 text-foreground rounded-tl-sm"
                      }`}>
                        {msg.content}
                      </div>
                      {msg.role === "assistant" && msg.emotion && (
                        <div className="flex items-center gap-2 px-1">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${
                            msg.emotion === "confused" ? "text-yellow-400 border-yellow-500/30 bg-yellow-500/10" :
                            msg.emotion === "stressed" ? "text-orange-400 border-orange-500/30 bg-orange-500/10" :
                            msg.emotion === "confident" ? "text-emerald-400 border-emerald-500/30 bg-emerald-500/10" :
                            "text-primary/80 border-primary/20 bg-primary/5"
                          }`}>
                            {msg.emotion}
                          </span>
                          {msg.voiceTone && (
                            <button
                              onClick={() => speakText(msg.content, msg.voiceTone)}
                              className="text-muted-foreground/40 hover:text-primary transition-colors"
                              title="Read aloud"
                            >
                              <Volume2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {isTyping && (
                <div className="flex justify-start">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center mr-2 shrink-0">
                    <Sparkles className="w-3.5 h-3.5 text-white" />
                  </div>
                  <div className="bg-white/5 border border-white/10 rounded-2xl rounded-tl-sm">
                    <TypingIndicator />
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Input area */}
            <div className="rounded-b-2xl border-x border-b border-white/8 bg-black/40 backdrop-blur-sm p-3">
              {/* Speaking indicator */}
              {isSpeaking && (
                <div className="flex items-center gap-2 mb-2 px-2">
                  <div className="flex gap-0.5">
                    {[0,1,2].map(i => (
                      <motion.div
                        key={i}
                        className="w-0.5 rounded-full bg-primary"
                        animate={{ height: [4, 12, 4] }}
                        transition={{ duration: 0.5, delay: i*0.1, repeat: Infinity }}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-primary">Speaking...</span>
                  <button
                    onClick={stopSpeaking}
                    className="ml-auto text-xs text-muted-foreground hover:text-red-400 flex items-center gap-1"
                  >
                    <VolumeX className="w-3 h-3" />
                    Stop
                  </button>
                </div>
              )}

              <div className="flex items-end gap-2">
                <button
                  onClick={toggleMic}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                    isMicOn
                      ? "bg-red-500/20 border border-red-500/50 text-red-400 shadow-[0_0_15px_rgba(255,0,0,0.2)]"
                      : "bg-white/5 border border-white/10 text-muted-foreground hover:text-primary hover:border-primary/30"
                  }`}
                >
                  {isMicOn ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>

                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={activeTab === "socratic" ? "Ask anything — simple gets direct answers, complex gets Socratic guidance..." : "Type your message..."}
                  rows={1}
                  className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/50 resize-none outline-none min-h-[40px] max-h-32 overflow-y-auto"
                  style={{ lineHeight: "1.5" }}
                />

                <motion.button
                  onClick={() => handleSend()}
                  disabled={!input.trim() || isTyping}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shrink-0 disabled:opacity-30 disabled:cursor-not-allowed shadow-[0_0_15px_rgba(0,255,255,0.2)]"
                >
                  <Send className="w-4 h-4 text-white" />
                </motion.button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
