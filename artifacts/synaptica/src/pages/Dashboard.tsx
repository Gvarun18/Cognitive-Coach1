import { useGetDailySummary, useGetWellnessStatus, useGetActivePomodoro, useGetReminders } from "@workspace/api-client-react";
import { Layout } from "@/components/Layout";
import { motion } from "framer-motion";
import { CheckSquare, Timer, Heart, Bell, Mic, Play, BrainCircuit } from "lucide-react";
import { useVoice } from "@/hooks/use-voice";

export default function Dashboard() {
  const { data: summary, isLoading: loadingSummary } = useGetDailySummary();
  const { data: wellness, isLoading: loadingWellness } = useGetWellnessStatus();
  const { data: activePomodoro } = useGetActivePomodoro();
  const { data: reminders } = useGetReminders();
  
  const { speak, isSpeaking } = useVoice();

  const handleSpeakSummary = () => {
    if (summary?.spokenSummary) {
      speak(summary.spokenSummary, "confident");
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
          <h1 className="text-4xl font-display font-bold text-foreground mb-2">Good Morning, Student</h1>
          <p className="text-muted-foreground text-lg">Synaptica is tracking your focus and wellness.</p>
        </div>
        <button 
          onClick={handleSpeakSummary}
          disabled={isSpeaking || !summary}
          className="flex items-center gap-2 px-6 py-3 rounded-full bg-primary/20 text-primary border border-primary/50 hover:bg-primary/30 transition-all text-glow shadow-[0_0_20px_rgba(0,255,255,0.2)] disabled:opacity-50"
        >
          {isSpeaking ? <BrainCircuit className="w-5 h-5 animate-pulse" /> : <Play className="w-5 h-5" />}
          {isSpeaking ? "Speaking Briefing..." : "Read Daily Briefing"}
        </button>
      </div>

      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
      >
        {/* Task Summary Card */}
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
              style={{ width: `${summary?.completionRate || 0}%` }}
            />
          </div>
        </motion.div>

        {/* Pomodoro Focus Card */}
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
              <div className="text-2xl font-display font-bold text-secondary text-glow-accent mb-1">
                {activePomodoro.session.subject}
              </div>
              <p className="text-sm text-muted-foreground">Session in progress...</p>
            </div>
          ) : (
            <div>
              <div className="text-2xl font-display font-bold text-muted-foreground mb-1">Idle</div>
              <p className="text-sm text-muted-foreground">Ready to start a session?</p>
            </div>
          )}
        </motion.div>

        {/* Wellness Card */}
        <motion.div variants={itemVariants} className="glass-panel p-6 rounded-2xl glass-panel-hover group relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <Heart className="w-16 h-16" />
          </div>
          <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center mb-4 border border-accent/30 text-accent">
            <Heart className="w-6 h-6" />
          </div>
          <h3 className="text-muted-foreground font-medium mb-1">Burnout Risk</h3>
          <div className="text-2xl font-display font-bold capitalize text-white mb-2 flex items-center gap-2">
            {wellness?.burnoutRisk || "Unknown"}
            {wellness?.burnoutRisk === 'high' && <span className="w-3 h-3 rounded-full bg-destructive animate-pulse" />}
          </div>
          <p className="text-sm text-muted-foreground truncate">
            Stress Level: {wellness?.stressLevel || 0}/10
          </p>
        </motion.div>

        {/* Reminders Card */}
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

      {/* Main Content Area */}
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
           
           <h2 className="text-2xl font-display font-bold mb-4 flex items-center gap-2 relative z-10">
             <Mic className="text-primary" /> Vocal Emotion Engine Active
           </h2>
           <p className="text-muted-foreground mb-6 relative z-10">
             Synaptica analyzes your vocal patterns in real-time. Speak naturally to add tasks, start focus sessions, or ask for study guidance.
           </p>
           
           <div className="flex-1 flex items-center justify-center relative z-10 my-8">
             <div className="relative w-48 h-48">
               <div className="absolute inset-0 rounded-full border-2 border-primary/30 border-dashed animate-[spin_10s_linear_infinite]" />
               <div className="absolute inset-2 rounded-full border border-secondary/40 border-dotted animate-[spin_15s_linear_infinite_reverse]" />
               <div className="absolute inset-0 flex items-center justify-center">
                  <img src={`${import.meta.env.BASE_URL}images/ai-core.png`} alt="Core" className="w-32 h-32 rounded-full animate-pulse" />
               </div>
             </div>
           </div>
           
           <div className="flex justify-center relative z-10">
              <button className="flex items-center gap-3 px-8 py-4 rounded-full bg-gradient-to-r from-primary to-secondary text-white font-bold tracking-wider hover:shadow-[0_0_30px_rgba(0,255,255,0.4)] transition-all hover:-translate-y-1">
                <Mic className="w-6 h-6" /> INITIATE VOICE COMMAND
              </button>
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
                <div key={task.id} className="p-4 rounded-xl bg-destructive/10 border border-destructive/30 hover:bg-destructive/20 transition-colors cursor-pointer">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-medium text-destructive-foreground">{task.title}</h4>
                    <span className="text-xs px-2 py-1 rounded bg-destructive/20 text-destructive border border-destructive/30 uppercase tracking-wider font-bold">Urgent</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{task.subject || "No subject"}</p>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <CheckSquare className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p>No urgent tasks. Great job!</p>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </Layout>
  );
}
