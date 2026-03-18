import { useState } from "react";
import { useGetSubjects, useCreateSubject, useUpdateSubject, getGetSubjectsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { BookOpen, TrendingUp, AlertTriangle, Plus, Volume2, Mic, Square } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useVoice } from "@/hooks/use-voice";

const EMOJIS = ["📚", "🧪", "🔢", "📜", "🌍", "💻", "🎨", "🎵", "🏛️", "⚗️"];

const SUBJECT_STRATEGIES: Record<string, string[]> = {
  physics: ["Practice problems daily", "Draw force diagrams", "Review derivations"],
  math: ["Solve without calculator first", "Review theorems", "Practice proofs"],
  chemistry: ["Memorize periodic trends", "Balance equations daily", "Lab report review"],
  biology: ["Use mind maps", "Flashcards for terms", "Review diagrams"],
  history: ["Create timelines", "Compare events", "Essay practice"],
  english: ["Read widely", "Vocabulary building", "Essay structures"],
  computer: ["Build projects", "Code daily", "Debug exercises"],
};

function getStrategies(name: string): string[] {
  const lower = name.toLowerCase();
  for (const key of Object.keys(SUBJECT_STRATEGIES)) {
    if (lower.includes(key)) return SUBJECT_STRATEGIES[key];
  }
  return ["Review notes regularly", "Practice past papers", "Teach the concept to someone else"];
}

export default function Subjects() {
  const { data: subjects = [] } = useGetSubjects();
  const queryClient = useQueryClient();
  const [newSub, setNewSub] = useState("");
  const [emoji, setEmoji] = useState(EMOJIS[0]);

  const { isListening, startListening, stopListening, transcript, speak } = useVoice();

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getGetSubjectsQueryKey() });

  const { mutate: create } = useCreateSubject({
    mutation: {
      onSuccess: (data) => {
        invalidate();
        setNewSub("");
        speak(`${data.name} added to your knowledge hub. Start tracking your mastery!`, "confident");
      }
    }
  });

  const { mutate: updateSubject } = useUpdateSubject({ mutation: { onSuccess: invalidate } });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSub.trim()) return;
    create({ data: { name: newSub.trim(), emoji } });
  };

  const handleSpeakSubject = (sub: typeof subjects[0]) => {
    const score = Math.round(sub.confidenceScore * 100);
    const hours = Math.floor(sub.totalStudyMinutes / 60);
    const mins = sub.totalStudyMinutes % 60;
    const msg = `${sub.name}: your confidence is ${score} percent. You have studied for ${hours} hours and ${mins} minutes. ${
      sub.weakAreas?.length ? `Weak areas to review: ${sub.weakAreas.join(', ')}.` : 'No weak areas identified yet. Keep it up!'
    }`;
    speak(msg, score < 50 ? "calm_slow" : "confident");
  };

  // sync mic transcript to input
  if (transcript && isListening && !newSub.includes(transcript)) {
    setNewSub(transcript);
  }

  const confidencePct = (score: number) => Math.round(score * 100);

  const confidenceColor = (pct: number) => {
    if (pct >= 75) return 'from-emerald-400 to-primary';
    if (pct >= 50) return 'from-yellow-400 to-secondary';
    return 'from-red-400 to-orange-400';
  };

  return (
    <Layout>
      <div className="mb-8 flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-display font-bold mb-2">Knowledge Hub</h1>
          <p className="text-muted-foreground text-lg">Multi-subject confidence tracking and study strategies.</p>
        </div>

        <form onSubmit={handleAdd} className="flex gap-2 items-center">
          <select value={emoji} onChange={e => setEmoji(e.target.value)}
            className="bg-card border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-primary text-lg">
            {EMOJIS.map(e => <option key={e} value={e}>{e}</option>)}
          </select>

          <button type="button" onClick={isListening ? stopListening : startListening}
            className={`p-2.5 rounded-xl transition-all border ${isListening ? 'bg-destructive/20 text-destructive border-destructive/50 animate-pulse' : 'bg-white/5 border-white/10 text-muted-foreground hover:text-primary'}`}>
            {isListening ? <Square className="w-4 h-4 fill-current" /> : <Mic className="w-4 h-4" />}
          </button>

          <input
            value={newSub}
            onChange={e => setNewSub(e.target.value)}
            placeholder="Add new subject..."
            className="bg-card border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary w-44"
          />
          <button type="submit" disabled={!newSub.trim()}
            className="px-4 py-2.5 bg-primary text-primary-foreground rounded-xl font-bold disabled:opacity-50 hover:shadow-[0_0_15px_rgba(0,255,255,0.3)] transition-all">
            <Plus className="w-4 h-4" />
          </button>
        </form>
      </div>

      {subjects.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <BookOpen className="w-16 h-16 mx-auto mb-4 opacity-20" />
          <h3 className="text-xl font-medium text-white mb-2">No subjects yet</h3>
          <p>Add your first subject to start tracking mastery.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {subjects.map((sub, i) => {
              const pct = confidencePct(sub.confidenceScore);
              const strategies = getStrategies(sub.name);
              return (
                <motion.div
                  key={sub.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: i * 0.05 }}
                  className="glass-panel p-6 rounded-2xl flex flex-col group"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-2xl border border-primary/20">
                      {sub.emoji || '📚'}
                    </div>
                    <div className="flex gap-2 items-center">
                      <div className="text-right">
                        <div className="text-2xl font-display font-bold text-white">{pct}%</div>
                        <div className="text-xs text-muted-foreground uppercase tracking-wider">Confidence</div>
                      </div>
                      <button onClick={() => handleSpeakSubject(sub)} title="Hear subject summary"
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-primary/20 text-muted-foreground hover:text-primary border border-white/10 transition-all opacity-0 group-hover:opacity-100">
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <h3 className="text-2xl font-display font-bold text-white mb-4">{sub.name}</h3>

                  {/* Confidence bar */}
                  <div className="mb-4">
                    <div className="flex justify-between text-xs mb-1.5 text-muted-foreground">
                      <span>Mastery Level</span>
                      <span className={pct >= 75 ? 'text-emerald-400' : pct >= 50 ? 'text-yellow-400' : 'text-red-400'}>{pct}%</span>
                    </div>
                    <div className="h-2.5 w-full bg-black/40 rounded-full overflow-hidden">
                      <motion.div
                        className={`h-full bg-gradient-to-r rounded-full ${confidenceColor(pct)}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 1, delay: i * 0.05 }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-gray-300 mb-4">
                    <TrendingUp className="w-4 h-4 text-emerald-400" />
                    {Math.floor(sub.totalStudyMinutes / 60)}h {sub.totalStudyMinutes % 60}m studied
                  </div>

                  {/* Study strategies */}
                  <div className="mb-4">
                    <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Study Strategies</div>
                    <ul className="space-y-1">
                      {strategies.map((s, j) => (
                        <li key={j} className="flex items-start gap-2 text-xs text-gray-300">
                          <span className="text-primary mt-0.5">•</span> {s}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Update confidence buttons */}
                  <div className="mb-4">
                    <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Update Confidence</div>
                    <div className="flex gap-1">
                      {[25, 50, 75, 100].map(val => (
                        <button key={val}
                          onClick={() => { updateSubject({ id: sub.id, data: { confidenceScore: val / 100 } }); speak(`${sub.name} confidence updated to ${val} percent.`, "confident"); }}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-medium border transition-all ${pct === val ? 'bg-primary text-primary-foreground border-primary' : 'bg-white/5 border-white/10 text-muted-foreground hover:border-primary/30 hover:text-white'}`}
                        >
                          {val}%
                        </button>
                      ))}
                    </div>
                  </div>

                  {sub.weakAreas && sub.weakAreas.length > 0 && (
                    <div className="mt-auto p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-sm">
                      <div className="flex items-center gap-2 text-destructive font-medium mb-2">
                        <AlertTriangle className="w-4 h-4" /> Weak Areas
                      </div>
                      <ul className="space-y-1">
                        {sub.weakAreas.map(area => (
                          <li key={area} className="flex items-start gap-2 text-xs text-gray-300">
                            <span className="text-destructive mt-0.5">→</span> {area}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </Layout>
  );
}
