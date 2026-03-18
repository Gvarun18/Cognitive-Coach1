import { useState, useEffect } from "react";
import { useGetActivePomodoro, useStartPomodoroSession, useUpdatePomodoroSession, getGetActivePomodoroQueryKey, getGetProductivityStatsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { motion } from "framer-motion";
import { Play, Pause, Square, Timer, Target } from "lucide-react";
import { useVoice } from "@/hooks/use-voice";

export default function Pomodoro() {
  const queryClient = useQueryClient();
  const { data: activeData } = useGetActivePomodoro();
  const session = activeData?.session;
  
  const [subject, setSubject] = useState("Physics Revision");
  const [minutes, setMinutes] = useState(25);
  
  const { speak } = useVoice();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getGetActivePomodoroQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetProductivityStatsQueryKey() });
  };

  const { mutate: startSession, isPending: starting } = useStartPomodoroSession({ 
    mutation: { 
      onSuccess: () => {
        invalidate();
        speak(`Starting ${minutes} minute deep work session on ${subject}. Let's focus.`, "confident");
      }
    }
  });
  
  const { mutate: updateSession } = useUpdatePomodoroSession({ 
    mutation: { 
      onSuccess: (data) => {
        invalidate();
        if (data.status === 'completed') {
           speak(`Session completed. You focused for ${data.focusedMinutes} minutes. Great job!`, "confident");
        }
      }
    }
  });

  // Local timer state for smooth animation
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    if (session && session.status === 'active') {
      const start = new Date(session.startedAt).getTime();
      const totalMs = session.plannedMinutes * 60 * 1000;
      
      const updateTimer = () => {
        const now = new Date().getTime();
        const elapsed = now - start;
        const remaining = Math.max(0, totalMs - elapsed);
        setTimeLeft(remaining);
        
        if (remaining === 0) {
          // Auto complete
          updateSession({ id: session.id, data: { status: 'completed', focusedMinutes: session.plannedMinutes }});
        }
      };
      
      updateTimer();
      const interval = setInterval(updateTimer, 1000);
      return () => clearInterval(interval);
    } else {
      setTimeLeft(minutes * 60 * 1000);
    }
  }, [session, minutes, updateSession]);

  const handleStart = () => {
    startSession({ data: { subject, plannedMinutes: minutes } });
  };

  const handleStop = () => {
    if (session) {
      const elapsedMins = Math.floor((session.plannedMinutes * 60 * 1000 - timeLeft) / 60000);
      updateSession({ id: session.id, data: { status: 'aborted', focusedMinutes: elapsedMins } });
    }
  };

  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const progress = session ? 1 - (timeLeft / (session.plannedMinutes * 60 * 1000)) : 0;
  const strokeDasharray = 2 * Math.PI * 120;
  const strokeDashoffset = strokeDasharray * (1 - progress);

  return (
    <Layout>
      <div className="max-w-3xl mx-auto mt-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-display font-bold mb-4">Voice Focus Coach</h1>
          <p className="text-muted-foreground text-lg">Enter deep work. Synaptica will guide you.</p>
        </div>

        <div className="glass-panel p-12 rounded-[2.5rem] relative overflow-hidden flex flex-col items-center">
          {/* Background glow based on state */}
          <div className={`absolute inset-0 opacity-20 blur-3xl rounded-full transition-colors duration-1000 ${
            session?.status === 'active' ? 'bg-secondary' : 'bg-transparent'
          }`} />

          {!session ? (
            <div className="w-full max-w-sm space-y-6 relative z-10">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">What are we focusing on?</label>
                <input 
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-white text-lg focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2 flex justify-between">
                  <span>Duration</span>
                  <span className="text-white">{minutes} minutes</span>
                </label>
                <input 
                  type="range" 
                  min="5" max="120" step="5"
                  value={minutes}
                  onChange={e => setMinutes(Number(e.target.value))}
                  className="w-full accent-primary"
                />
              </div>

              <button 
                onClick={handleStart}
                disabled={starting}
                className="w-full py-4 rounded-xl bg-gradient-to-r from-primary to-secondary text-white font-bold tracking-wider text-lg hover:shadow-[0_0_30px_rgba(0,255,255,0.4)] transition-all hover:-translate-y-1 mt-8 flex items-center justify-center gap-2"
              >
                <Play className="fill-current w-6 h-6" /> BEGIN FOCUS SESSION
              </button>
            </div>
          ) : (
            <div className="relative z-10 flex flex-col items-center">
              <h2 className="text-2xl font-display font-bold mb-8 text-glow-accent text-secondary">{session.subject}</h2>
              
              <div className="relative w-80 h-80 flex items-center justify-center">
                {/* SVG Ring Timer */}
                <svg className="absolute inset-0 w-full h-full -rotate-90 drop-shadow-[0_0_15px_rgba(0,255,255,0.5)]">
                  <circle 
                    cx="160" cy="160" r="120" 
                    fill="none" 
                    stroke="rgba(255,255,255,0.05)" 
                    strokeWidth="8"
                  />
                  <motion.circle 
                    cx="160" cy="160" r="120" 
                    fill="none" 
                    stroke="url(#gradient)" 
                    strokeWidth="8"
                    strokeLinecap="round"
                    animate={{ strokeDashoffset }}
                    style={{ strokeDasharray }}
                    transition={{ duration: 1, ease: "linear" }}
                  />
                  <defs>
                    <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="hsl(var(--primary))" />
                      <stop offset="100%" stopColor="hsl(var(--secondary))" />
                    </linearGradient>
                  </defs>
                </svg>
                
                <div className="text-center">
                  <div className="text-6xl font-display font-bold tabular-nums text-white text-glow">
                    {formatTime(timeLeft)}
                  </div>
                  <div className="text-muted-foreground mt-2 flex items-center justify-center gap-2">
                    <Target className="w-4 h-4 text-primary" /> Deep Work
                  </div>
                </div>
              </div>
              
              <button 
                onClick={handleStop}
                className="mt-12 px-8 py-3 rounded-full border border-destructive/50 text-destructive hover:bg-destructive/10 transition-all flex items-center gap-2 font-medium tracking-wide"
              >
                <Square className="fill-current w-4 h-4" /> END SESSION EARLY
              </button>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
