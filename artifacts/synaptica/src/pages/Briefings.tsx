import { useGetMorningBriefing, useGetEveningBriefing } from "@workspace/api-client-react";
import { Layout } from "@/components/Layout";
import { motion } from "framer-motion";
import { Sun, Moon, Play, CheckCircle2 } from "lucide-react";
import { useVoice } from "@/hooks/use-voice";

export default function Briefings() {
  const { data: morning } = useGetMorningBriefing();
  const { data: evening } = useGetEveningBriefing();
  const { speak, isSpeaking } = useVoice();

  return (
    <Layout>
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-display font-bold mb-2">Daily Briefings</h1>
        <p className="text-muted-foreground text-lg">Your personalized audio summaries.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
        {/* Morning Briefing */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass-panel rounded-[2rem] p-8 relative overflow-hidden group"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-orange-500/10 to-transparent opacity-50 pointer-events-none" />
          
          <div className="relative z-10">
            <div className="w-16 h-16 rounded-full bg-orange-500/20 flex items-center justify-center text-orange-400 mb-6 border border-orange-500/30">
              <Sun className="w-8 h-8" />
            </div>
            
            <h2 className="text-3xl font-display font-bold mb-2 text-white">Morning Setup</h2>
            <p className="text-orange-200/80 mb-8 h-12">{morning?.greeting}</p>
            
            <button 
              onClick={() => morning && speak(morning.spokenBriefing, 'confident')}
              className="w-full py-4 rounded-xl bg-orange-500/20 text-orange-400 font-bold tracking-wider hover:bg-orange-500/30 border border-orange-500/50 transition-all flex items-center justify-center gap-2 mb-8"
            >
              <Play className="fill-current w-5 h-5" /> PLAY MORNING BRIEFING
            </button>
            
            {morning && (
              <div className="space-y-6">
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-3">Focus Goal</h4>
                  <div className="p-4 rounded-xl bg-black/40 border border-white/5 text-gray-200">
                    "{morning.focusGoal}"
                  </div>
                </div>
                
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-3">Priority Tasks</h4>
                  <ul className="space-y-2">
                    {morning.todaysTasks.slice(0,3).map(t => (
                      <li key={t.id} className="flex items-start gap-2 text-sm text-gray-300">
                        <CheckCircle2 className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" /> {t.title}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </motion.div>

        {/* Evening Briefing */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass-panel rounded-[2rem] p-8 relative overflow-hidden group"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-transparent opacity-50 pointer-events-none" />
          
          <div className="relative z-10">
            <div className="w-16 h-16 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 mb-6 border border-indigo-500/30">
              <Moon className="w-8 h-8" />
            </div>
            
            <h2 className="text-3xl font-display font-bold mb-2 text-white">Evening Wind-Down</h2>
            <p className="text-indigo-200/80 mb-8 h-12">{evening?.summary}</p>
            
            <button 
              onClick={() => evening && speak(evening.spokenSummary, 'calm_slow')}
              className="w-full py-4 rounded-xl bg-indigo-500/20 text-indigo-400 font-bold tracking-wider hover:bg-indigo-500/30 border border-indigo-500/50 transition-all flex items-center justify-center gap-2 mb-8"
            >
              <Play className="fill-current w-5 h-5" /> PLAY EVENING SUMMARY
            </button>
            
            {evening && (
              <div className="space-y-6">
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-3">Daily Stats</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-black/40 border border-white/5 text-center">
                      <div className="text-2xl font-display font-bold text-indigo-400">{evening.completedTasks}</div>
                      <div className="text-xs text-muted-foreground mt-1">Tasks Done</div>
                    </div>
                    <div className="p-4 rounded-xl bg-black/40 border border-white/5 text-center">
                      <div className="text-2xl font-display font-bold text-indigo-400">{evening.focusMinutesToday}</div>
                      <div className="text-xs text-muted-foreground mt-1">Focus Mins</div>
                    </div>
                  </div>
                </div>
                
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-3">Wellness Check</h4>
                  <div className="p-4 rounded-xl bg-black/40 border border-white/5 text-gray-200 text-sm leading-relaxed">
                    {evening.wellnessCheck}
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </Layout>
  );
}
