import { useState } from "react";
import { useGetWellnessStatus, useLogStressEvent, getGetWellnessStatusQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { Heart, Activity, ShieldAlert, Coffee, Volume2, VolumeX, Brain, Mic, Square } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useVoice } from "@/hooks/use-voice";

const wellnessTips = [
  "Take 5 slow deep breaths right now.",
  "Drink a glass of water.",
  "Step outside for 5 minutes.",
  "Do a quick 2-minute body stretch.",
  "Close your eyes and rest for 3 minutes.",
  "Write down 3 things you're grateful for.",
];

const moodEmojis = [
  { emoji: "😄", label: "Great", level: 1 },
  { emoji: "🙂", label: "Good", level: 2 },
  { emoji: "😐", label: "Okay", level: 4 },
  { emoji: "😟", label: "Stressed", level: 6 },
  { emoji: "😰", label: "Anxious", level: 8 },
  { emoji: "🥵", label: "Overwhelmed", level: 10 },
];

export default function Wellness() {
  const { data: wellness } = useGetWellnessStatus();
  const queryClient = useQueryClient();
  const [customLevel, setCustomLevel] = useState(5);
  const [isLogging, setIsLogging] = useState(false);
  const [selectedTip, setSelectedTip] = useState<number | null>(null);

  const { speak, isSpeaking, stopSpeaking, isListening, startListening, stopListening } = useVoice();

  const { mutate: logStress, isPending } = useLogStressEvent({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWellnessStatusQueryKey() });
        setIsLogging(false);
        if (customLevel >= 7) {
          speak("I hear you. That's a high stress level. Let me help. Take a deep breath first. You don't have to solve everything right now. Break it into one small step.", "calm_slow");
        } else if (customLevel >= 5) {
          speak("Moderate stress detected. Let's take it steady. Consider a short break and focus on one thing at a time.", "empathetic");
        } else {
          speak("Stress level noted. You're doing well. Keep the momentum going!", "confident");
        }
      }
    }
  });

  const handleLogMood = (level: number) => {
    setCustomLevel(level);
    logStress({ data: { level } });
  };

  const handleSpeakWellness = () => {
    if (!wellness) return;
    if (isSpeaking) { stopSpeaking(); return; }
    const msg = `Your burnout risk is ${wellness.burnoutRisk}. Current stress level is ${wellness.stressLevel} out of 10. ${wellness.interventionMessage || (wellness.burnoutRisk === 'low' ? "You're doing great. Keep maintaining healthy study habits." : "Please consider a short recovery break.")}`;
    speak(msg, wellness.burnoutRisk === 'high' || wellness.burnoutRisk === 'critical' ? "calm_slow" : "empathetic");
  };

  const handleSpeakTip = (tip: string) => {
    speak(tip, "calm_slow");
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'low': return 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';
      case 'medium': return 'text-yellow-400 border-yellow-500/30 bg-yellow-500/10';
      case 'high': return 'text-orange-400 border-orange-500/30 bg-orange-500/10';
      case 'critical': return 'text-destructive border-destructive/30 bg-destructive/10';
      default: return 'text-primary border-primary/30 bg-primary/10';
    }
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto mt-8">
        <div className="flex justify-between items-center mb-12">
          <div>
            <h1 className="text-4xl font-display font-bold mb-2">Burnout & Wellness Guard</h1>
            <p className="text-muted-foreground">Synaptica monitors your cognitive load to prevent burnout before it happens.</p>
          </div>
          <button
            onClick={handleSpeakWellness}
            disabled={!wellness}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary/20 text-primary border border-primary/50 hover:bg-primary/30 transition-all text-sm font-bold disabled:opacity-50"
          >
            {isSpeaking ? <><VolumeX className="w-4 h-4" /> Stop</> : <><Volume2 className="w-4 h-4" /> Speak Status</>}
          </button>
        </div>

        {wellness && (
          <div className="space-y-8">
            {/* Main Status Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="glass-panel p-8 rounded-3xl relative overflow-hidden text-center"
            >
              {(wellness.burnoutRisk === 'high' || wellness.burnoutRisk === 'critical') && (
                <div className="absolute inset-0 bg-destructive/10 animate-pulse" />
              )}
              <div className="relative z-10 flex flex-col items-center">
                <Heart className={`w-16 h-16 mb-4 ${wellness.burnoutRisk === 'high' || wellness.burnoutRisk === 'critical' ? 'text-destructive' : wellness.burnoutRisk === 'medium' ? 'text-yellow-400' : 'text-emerald-400'}`} />
                <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-widest mb-3">Burnout Risk Level</h2>

                <div className={`px-8 py-3 rounded-full border mb-6 text-2xl font-bold capitalize tracking-wider ${getRiskColor(wellness.burnoutRisk)}`}>
                  {wellness.burnoutRisk} Risk
                </div>

                <div className="w-full max-w-md mb-4">
                  <div className="flex justify-between text-sm mb-2 text-muted-foreground">
                    <span>Cognitive Stress Load</span>
                    <span className="text-white font-bold">{wellness.stressLevel.toFixed(1)} / 10</span>
                  </div>
                  <div className="h-4 w-full bg-black/40 rounded-full overflow-hidden">
                    <motion.div
                      className={`h-full rounded-full transition-all duration-1000 ${wellness.stressLevel >= 8 ? 'bg-destructive' : wellness.stressLevel >= 5 ? 'bg-orange-400' : 'bg-gradient-to-r from-emerald-400 to-yellow-400'}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${(wellness.stressLevel / 10) * 100}%` }}
                      transition={{ duration: 1.5 }}
                    />
                  </div>
                </div>

                {/* Mood quick-log */}
                <div className="mt-4">
                  <p className="text-sm text-muted-foreground mb-3">How are you feeling right now?</p>
                  <div className="flex gap-3 flex-wrap justify-center">
                    {moodEmojis.map(m => (
                      <button
                        key={m.label}
                        onClick={() => handleLogMood(m.level)}
                        disabled={isPending}
                        title={`${m.label} — stress level ${m.level}`}
                        className="flex flex-col items-center gap-1 p-3 rounded-xl bg-white/5 border border-white/10 hover:border-primary/30 hover:bg-primary/10 transition-all group disabled:opacity-50"
                      >
                        <span className="text-2xl group-hover:scale-125 transition-transform">{m.emoji}</span>
                        <span className="text-xs text-muted-foreground">{m.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Intervention Message */}
            <AnimatePresence>
              {wellness.interventionMessage && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                  className="p-6 rounded-2xl bg-destructive/20 border border-destructive/50 flex gap-4 items-start"
                >
                  <ShieldAlert className="w-8 h-8 text-destructive shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-destructive mb-2">Synaptica Intervention</h3>
                    <p className="text-white text-lg leading-relaxed">{wellness.interventionMessage}</p>
                  </div>
                  <button
                    onClick={() => speak(wellness.interventionMessage!, "calm_slow")}
                    className="shrink-0 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all"
                    title="Hear intervention message"
                  >
                    <Volume2 className="w-5 h-5" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Custom stress log */}
              <div className="glass-panel p-6 rounded-2xl">
                <h3 className="text-xl font-display font-bold mb-4 flex items-center gap-2">
                  <Activity className="text-secondary" /> Manual Stress Log
                </h3>
                <p className="text-sm text-muted-foreground mb-4">Feeling overwhelmed? Log your exact stress level to trigger personalized recovery protocols.</p>

                <div className="mb-4">
                  <div className="flex justify-between text-sm mb-2 text-muted-foreground">
                    <span>Stress Level</span>
                    <span className="text-white font-bold">{customLevel} / 10</span>
                  </div>
                  <input
                    type="range" min="1" max="10" step="1"
                    value={customLevel}
                    onChange={e => setCustomLevel(Number(e.target.value))}
                    className="w-full accent-primary"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground mt-1">
                    <span>Calm</span><span>Moderate</span><span>Critical</span>
                  </div>
                </div>

                <button
                  onClick={() => logStress({ data: { level: customLevel } })}
                  disabled={isPending}
                  className="w-full py-3 rounded-xl bg-secondary/20 text-secondary border border-secondary/50 font-bold hover:bg-secondary/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Brain className="w-5 h-5" /> {isPending ? "Logging..." : `Log Level ${customLevel}`}
                </button>

                <div className="mt-4 grid grid-cols-3 gap-2">
                  {[3, 5, 8].map(level => (
                    <button
                      key={level}
                      onClick={() => { setCustomLevel(level); logStress({ data: { level } }); }}
                      disabled={isPending}
                      className="py-2 rounded-xl border border-white/10 hover:bg-white/10 transition-all text-sm font-medium text-muted-foreground hover:text-white disabled:opacity-50"
                    >
                      Quick {level}
                    </button>
                  ))}
                </div>
              </div>

              {/* Recovery protocols */}
              <div className="glass-panel p-6 rounded-2xl">
                <h3 className="text-xl font-display font-bold mb-4 flex items-center gap-2">
                  <Coffee className="text-emerald-400" /> Recovery Protocols
                </h3>
                <ul className="space-y-2 mb-4">
                  {wellness.recoveryActivities.map((act, i) => (
                    <li key={i} className="flex items-center justify-between p-3 rounded-xl bg-black/40 border border-white/5 group">
                      <div className="flex items-center gap-3 text-gray-300 text-sm">
                        <div className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" /> {act}
                      </div>
                      <button onClick={() => { setSelectedTip(i); speak(act, "calm_slow"); }}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded text-muted-foreground hover:text-primary transition-all">
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>

                <div className="border-t border-white/5 pt-4">
                  <h4 className="text-sm font-medium text-muted-foreground mb-3">Emergency Wellness Tips</h4>
                  <div className="flex flex-wrap gap-2">
                    {wellnessTips.slice(0, 3).map((tip, i) => (
                      <button key={i} onClick={() => handleSpeakTip(tip)}
                        className="text-xs px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20 transition-all">
                        Tip {i + 1}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {!wellness && (
          <div className="text-center py-20 text-muted-foreground">
            <Heart className="w-16 h-16 mx-auto mb-4 opacity-20 animate-pulse" />
            <p>Loading wellness data...</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
