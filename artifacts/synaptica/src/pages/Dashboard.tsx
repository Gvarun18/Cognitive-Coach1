import { useState } from "react";
import { useGetDailySummary, useGetWellnessStatus, useGetActivePomodoro, useGetReminders, useCreateTask } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { motion } from "framer-motion";
import { CheckSquare, Timer, Heart, Bell, Mic, Play, BrainCircuit, Square } from "lucide-react";
import { useVoice } from "@/hooks/use-voice";

export default function Dashboard() {
  const { data: summary, isLoading: loadingSummary, refetch: refetchSummary } = useGetDailySummary();
  const { data: wellness } = useGetWellnessStatus();
  const { data: activePomodoro } = useGetActivePomodoro();
  const { data: reminders } = useGetReminders();
  const queryClient = useQueryClient();

  const { speak, isSpeaking, stopSpeaking, isListening, startListening, stopListening, transcript, setTranscript } = useVoice();
  const { mutate: createTask } = useCreateTask({ mutation: { onSuccess: () => queryClient.invalidateQueries() } });

  const [voiceStatus, setVoiceStatus] = useState<string>("");
  const [lastCommand, setLastCommand] = useState<string>("");

  const handleSpeakSummary = () => {
    if (isSpeaking) { stopSpeaking(); return; }
    if (summary?.spokenSummary) {
      speak(summary.spokenSummary, "confident");
    }
  };

  const processVoiceCommand = (cmd: string) => {
    const lower = cmd.toLowerCase();
    setLastCommand(cmd);

    if (lower.includes('add') || lower.includes('create') || lower.includes('task')) {
      const title = cmd.replace(/^(add|create|new)\s*(task)?\s*/i, '').trim();
      if (title) {
        createTask({ data: { title, priority: "medium" } });
        const msg = `Got it! I've added "${title}" to your tasks.`;
        setVoiceStatus(msg);
        speak(msg, "confident");
      }
    } else if (lower.includes('briefing') || lower.includes('summary') || lower.includes('today')) {
      if (summary?.spokenSummary) {
        speak(summary.spokenSummary, "confident");
        setVoiceStatus("Playing your daily briefing...");
      }
    } else if (lower.includes('stress') || lower.includes('tired') || lower.includes('overwhelm')) {
      const msg = "I hear that you're feeling stressed. Take a deep breath. Let's focus on one task at a time. You've got this.";
      setVoiceStatus(msg);
      speak(msg, "calm_slow");
    } else if (lower.includes('focus') || lower.includes('pomodoro') || lower.includes('session')) {
      const msg = "Head to the Pomodoro page to start a focus session. I'll keep you on track!";
      setVoiceStatus(msg);
      speak(msg, "energetic_fast");
    } else if (lower.includes('hello') || lower.includes('hi') || lower.includes('hey')) {
      const msg = "Hey there! I'm Synaptica, your AI study companion. What would you like to do today?";
      setVoiceStatus(msg);
      speak(msg, "confident");
    } else if (cmd.length > 2) {
      const msg = `You said: "${cmd}". I can help you add tasks, play your briefing, start focus sessions, or check on your wellness. What would you like?`;
      setVoiceStatus(msg);
      speak(msg, "neutral");
    }
  };

  const handleVoiceToggle = () => {
    if (isListening) {
      stopListening();
    } else {
      setVoiceStatus("Listening... Speak your command.");
      setTranscript("");
      startListening((final) => {
        stopListening();
        processVoiceCommand(final);
      });
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  return (
    <Layout>
      <div className="mb-8 flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-display font-bold text-foreground mb-2">
            {new Date().getHours() < 12 ? "Good Morning" : new Date().getHours() < 17 ? "Good Afternoon" : "Good Evening"}, Student
          </h1>
          <p className="text-muted-foreground text-lg">Synaptica is tracking your focus and wellness.</p>
        </div>
        <button
          onClick={handleSpeakSummary}
          disabled={!summary}
          className="flex items-center gap-2 px-6 py-3 rounded-full bg-primary/20 text-primary border border-primary/50 hover:bg-primary/30 transition-all shadow-[0_0_20px_rgba(0,255,255,0.2)] disabled:opacity-50"
        >
          {isSpeaking ? <BrainCircuit className="w-5 h-5 animate-pulse" /> : <Play className="w-5 h-5" />}
          {isSpeaking ? "Stop Speaking" : "Read Daily Briefing"}
        </button>
      </div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
      >
        <motion.div variants={itemVariants} className="glass-panel p-6 rounded-2xl glass-panel-hover group relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <CheckSquare className="w-16 h-16" />
          </div>
          <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center mb-4 border border-primary/30 text-primary">
            <CheckSquare className="w-6 h-6" />
          </div>
          <h3 className="text-muted-foreground font-medium mb-1">Tasks Today</h3>
          <div className="flex items-end gap-2">
            <span className="text-4xl font-display font-bold">{summary?.completedTasks || 0}</span>
            <span className="text-muted-foreground pb-1">/ {summary?.totalTasks || 0}</span>
          </div>
          <div className="mt-4 h-2 w-full bg-black/40 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary to-secondary transition-all duration-1000"
              style={{ width: `${(summary?.completionRate || 0) * 100}%` }}
            />
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="glass-panel p-6 rounded-2xl glass-panel-hover group relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <Timer className="w-16 h-16" />
          </div>
          <div className="w-12 h-12 rounded-xl bg-secondary/20 flex items-center justify-center mb-4 border border-secondary/30 text-secondary">
            <Timer className="w-6 h-6" />
          </div>
          <h3 className="text-muted-foreground font-medium mb-1">Active Focus</h3>
          {activePomodoro?.session ? (
            <div>
              <div className="text-2xl font-display font-bold text-secondary mb-1">{activePomodoro.session.subject}</div>
              <p className="text-sm text-muted-foreground">{activePomodoro.remainingMinutes}m remaining</p>
            </div>
          ) : (
            <div>
              <div className="text-2xl font-display font-bold text-muted-foreground mb-1">Idle</div>
              <p className="text-sm text-muted-foreground">Ready to start a session?</p>
            </div>
          )}
        </motion.div>

        <motion.div variants={itemVariants} className="glass-panel p-6 rounded-2xl glass-panel-hover group relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <Heart className="w-16 h-16" />
          </div>
          <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center mb-4 border border-accent/30 text-accent">
            <Heart className="w-6 h-6" />
          </div>
          <h3 className="text-muted-foreground font-medium mb-1">Burnout Risk</h3>
          <div className="text-2xl font-display font-bold capitalize text-white mb-2 flex items-center gap-2">
            {wellness?.burnoutRisk || "Low"}
            {wellness?.burnoutRisk === 'high' && <span className="w-3 h-3 rounded-full bg-destructive animate-pulse" />}
          </div>
          <p className="text-sm text-muted-foreground">Stress: {(wellness?.stressLevel || 0).toFixed(1)}/10</p>
        </motion.div>

        <motion.div variants={itemVariants} className="glass-panel p-6 rounded-2xl glass-panel-hover group relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <Bell className="w-16 h-16" />
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center mb-4 border border-emerald-500/30 text-emerald-400">
            <Bell className="w-6 h-6" />
          </div>
          <h3 className="text-muted-foreground font-medium mb-1">Upcoming</h3>
          <div className="text-3xl font-display font-bold text-white mb-1">
            {reminders?.filter(r => r.status === 'pending').length || 0}
          </div>
          <p className="text-sm text-muted-foreground">Pending reminders</p>
        </motion.div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-2 glass-panel rounded-2xl p-6 flex flex-col relative overflow-hidden"
        >
          <div className="absolute inset-0 opacity-10 pointer-events-none">
            <img src={`${import.meta.env.BASE_URL}images/hero-bg.png`} alt="" className="w-full h-full object-cover mix-blend-screen" />
          </div>

          <h2 className="text-2xl font-display font-bold mb-2 flex items-center gap-2 relative z-10">
            <Mic className={`${isListening ? 'text-destructive animate-pulse' : 'text-primary'}`} />
            Vocal Emotion Engine {isListening ? '— Listening...' : 'Active'}
          </h2>
          <p className="text-muted-foreground mb-4 relative z-10 text-sm">
            Speak naturally to add tasks, start focus sessions, or ask for study guidance.
          </p>

          {/* Live transcript */}
          {(isListening || transcript) && (
            <div className="relative z-10 mb-4 p-3 rounded-xl bg-black/50 border border-primary/30 text-sm">
              <span className="text-primary font-medium">You: </span>
              <span className="text-white">{transcript || "..."}</span>
            </div>
          )}

          {/* Voice response */}
          {voiceStatus && !isListening && (
            <div className="relative z-10 mb-4 p-3 rounded-xl bg-secondary/10 border border-secondary/30 text-sm">
              <span className="text-secondary font-medium">Synaptica: </span>
              <span className="text-white">{voiceStatus}</span>
            </div>
          )}

          <div className="flex-1 flex items-center justify-center relative z-10 my-4">
            <div className="relative w-40 h-40">
              <div className={`absolute inset-0 rounded-full border-2 border-primary/30 border-dashed ${isListening ? 'animate-[spin_3s_linear_infinite]' : 'animate-[spin_10s_linear_infinite]'}`} />
              <div className={`absolute inset-2 rounded-full border border-secondary/40 border-dotted ${isListening ? 'animate-[spin_4s_linear_infinite_reverse]' : 'animate-[spin_15s_linear_infinite_reverse]'}`} />
              {isListening && (
                <>
                  <div className="absolute inset-0 rounded-full bg-primary/5 animate-ping" />
                  <div className="absolute inset-4 rounded-full bg-primary/10 animate-ping" style={{ animationDelay: '0.3s' }} />
                </>
              )}
              <div className="absolute inset-0 flex items-center justify-center">
                <img src={`${import.meta.env.BASE_URL}images/ai-core.png`} alt="Core" className={`w-28 h-28 rounded-full ${isListening ? 'animate-none' : 'animate-pulse'}`} />
              </div>
            </div>
          </div>

          <div className="flex justify-center gap-4 relative z-10">
            <button
              onClick={handleVoiceToggle}
              className={`flex items-center gap-3 px-8 py-4 rounded-full font-bold tracking-wider transition-all hover:-translate-y-1 ${
                isListening
                  ? 'bg-destructive/20 text-destructive border border-destructive/50 shadow-[0_0_30px_rgba(255,0,0,0.3)]'
                  : 'bg-gradient-to-r from-primary to-secondary text-white hover:shadow-[0_0_30px_rgba(0,255,255,0.4)]'
              }`}
            >
              {isListening
                ? <><Square className="w-5 h-5 fill-current" /> STOP LISTENING</>
                : <><Mic className="w-5 h-5" /> INITIATE VOICE COMMAND</>
              }
            </button>
          </div>

          <div className="relative z-10 mt-4 flex flex-wrap gap-2 justify-center">
            {['"Add task study maths"', '"Play my briefing"', '"I am stressed"', '"Start focus session"'].map(cmd => (
              <button key={cmd} onClick={() => processVoiceCommand(cmd.replace(/"/g, ''))}
                className="text-xs px-3 py-1 rounded-full bg-white/5 border border-white/10 text-muted-foreground hover:text-primary hover:border-primary/30 transition-all">
                {cmd}
              </button>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-panel rounded-2xl p-6"
        >
          <h2 className="text-xl font-display font-bold mb-4 border-b border-white/10 pb-4">Urgent Tasks</h2>
          <div className="space-y-4">
            {summary?.urgentTasks?.length ? (
              summary.urgentTasks.map(task => (
                <div key={task.id} className="p-4 rounded-xl bg-destructive/10 border border-destructive/30 hover:bg-destructive/20 transition-colors">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-medium text-white">{task.title}</h4>
                    <span className="text-xs px-2 py-1 rounded bg-destructive/20 text-destructive border border-destructive/30 uppercase tracking-wider font-bold shrink-0 ml-2">Urgent</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{task.subject || "No subject"}</p>
                  {task.dueDate && <p className="text-xs text-destructive/80 mt-1">Due: {new Date(task.dueDate).toLocaleDateString()}</p>}
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <CheckSquare className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p>No urgent tasks. Great job!</p>
              </div>
            )}
          </div>

          {wellness?.interventionMessage && (
            <div className="mt-4 p-4 rounded-xl bg-orange-500/10 border border-orange-500/30">
              <p className="text-sm text-orange-300">{wellness.interventionMessage}</p>
              <button
                onClick={() => speak(wellness.interventionMessage!, 'calm_slow')}
                className="mt-2 text-xs text-orange-400 hover:text-orange-300 flex items-center gap-1"
              >
                <Play className="w-3 h-3" /> Hear this
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </Layout>
  );
}
