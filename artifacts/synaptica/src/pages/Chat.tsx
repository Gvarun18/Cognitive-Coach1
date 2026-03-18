import { useState, useRef, useEffect } from "react";
import { useSendChatMessage, useGetChatHistory, getGetChatHistoryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { useVoice } from "@/hooks/use-voice";
import { Mic, Send, Square, Activity, Brain } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function Chat() {
  const [input, setInput] = useState("");
  const queryClient = useQueryClient();
  const bottomRef = useRef<HTMLDivElement>(null);
  
  const { data: history = [] } = useGetChatHistory({ limit: 50 });
  const { mutate: sendMessage, isPending } = useSendChatMessage({
    mutation: {
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: getGetChatHistoryQueryKey() });
        speak(data.response, data.detectedEmotion === 'stressed' ? 'stressed' : 'neutral');
      }
    }
  });

  const { isListening, transcript, setTranscript, startListening, stopListening, speak, isSpeaking, stopSpeaking } = useVoice();

  // Sync voice transcript to input
  useEffect(() => {
    if (transcript) setInput(transcript);
  }, [transcript]);

  // Scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history, isPending]);

  const handleSend = () => {
    if (!input.trim() || isPending) return;
    
    sendMessage({
      data: {
        message: input,
        mode: "socratic"
      }
    });
    setInput("");
    setTranscript("");
    if (isListening) stopListening();
  };

  return (
    <Layout>
      <div className="flex flex-col h-[calc(100vh-6rem)]">
        {/* Header */}
        <div className="flex justify-between items-center mb-6 glass-panel p-4 rounded-2xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/20 border border-primary/50 flex items-center justify-center">
              <Brain className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-display font-bold">Socratic Study Mode</h2>
              <p className="text-sm text-muted-foreground">Guiding you to the answer, never giving it.</p>
            </div>
          </div>
          
          {/* Emotion Indicator */}
          <div className="flex items-center gap-3 px-4 py-2 bg-black/40 rounded-full border border-white/10">
            <Activity className="w-4 h-4 text-secondary animate-pulse" />
            <span className="text-sm font-medium text-secondary">Emotion Engine Active</span>
          </div>
        </div>

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto pr-4 space-y-6 no-scrollbar mb-6">
          <AnimatePresence initial={false}>
            {history.map((msg) => (
              <motion.div 
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[80%] p-5 rounded-2xl relative ${
                  msg.role === 'user' 
                    ? 'bg-primary/20 border border-primary/30 rounded-tr-sm text-white' 
                    : 'glass-panel rounded-tl-sm text-gray-200'
                }`}>
                  {msg.role === 'assistant' && msg.emotionState && (
                     <div className="absolute -top-3 -left-2 px-2 py-0.5 rounded text-[10px] uppercase tracking-wider font-bold bg-secondary/20 border border-secondary/50 text-secondary backdrop-blur-md">
                       Detected: {msg.emotionState}
                     </div>
                  )}
                  <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                </div>
              </motion.div>
            ))}
            
            {isPending && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex justify-start"
              >
                <div className="glass-panel p-5 rounded-2xl rounded-tl-sm flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div ref={bottomRef} />
        </div>

        {/* Input Area */}
        <div className="glass-panel p-2 rounded-2xl flex items-end gap-2 shrink-0">
          <button 
            onClick={isListening ? stopListening : startListening}
            className={`p-4 rounded-xl shrink-0 transition-all ${
              isListening 
                ? 'bg-destructive/20 text-destructive border border-destructive/50 shadow-[0_0_20px_rgba(255,0,0,0.3)] animate-pulse' 
                : 'bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-white border border-transparent'
            }`}
          >
            {isListening ? <Square className="w-6 h-6 fill-current" /> : <Mic className="w-6 h-6" />}
          </button>
          
          <textarea 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ask a question or explain your reasoning..."
            className="flex-1 bg-transparent border-none focus:ring-0 resize-none max-h-32 min-h-[60px] p-4 text-white placeholder:text-muted-foreground"
          />
          
          <button 
            onClick={handleSend}
            disabled={!input.trim() || isPending}
            className="p-4 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-[0_0_15px_rgba(0,255,255,0.4)] transition-all shrink-0 disabled:opacity-50 disabled:hover:shadow-none"
          >
            <Send className="w-6 h-6" />
          </button>
        </div>
        
        {isSpeaking && (
           <div className="mt-2 flex items-center justify-center gap-2 text-xs text-primary/70">
             <VolumeIndicator /> Synaptica is speaking... 
             <button onClick={stopSpeaking} className="underline hover:text-primary">Stop</button>
           </div>
        )}
      </div>
    </Layout>
  );
}

function VolumeIndicator() {
  return (
    <div className="flex items-end gap-0.5 h-3">
      {[1,2,3,4].map(i => (
        <motion.div 
          key={i}
          className="w-1 bg-primary rounded-t-sm"
          animate={{ height: ['20%', '100%', '20%'] }}
          transition={{ duration: 1, repeat: Infinity, delay: i * 0.1 }}
        />
      ))}
    </div>
  );
}
