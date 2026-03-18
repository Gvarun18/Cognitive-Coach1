import { useState } from "react";
import { useGetReminders, useCreateReminder, useUpdateReminder, useDeleteReminder, getGetRemindersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { Bell, Plus, Trash2, Clock, Zap, Mic, Square, Volume2, AlarmClock, CheckCircle, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useVoice } from "@/hooks/use-voice";

type Urgency = "low" | "medium" | "high" | "critical";

const urgencyColors: Record<Urgency, string> = {
  low: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  medium: "text-blue-400 border-blue-500/30 bg-blue-500/10",
  high: "text-orange-400 border-orange-500/30 bg-orange-500/10",
  critical: "text-destructive border-destructive/30 bg-destructive/10",
};

export default function Reminders() {
  const [isAdding, setIsAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const [urgency, setUrgency] = useState<Urgency>("medium");
  const [description, setDescription] = useState("");
  const [autoChain, setAutoChain] = useState(false);
  const [snoozeMinutes, setSnoozeMinutes] = useState<Record<number, string>>({});

  const queryClient = useQueryClient();
  const { data: reminders = [] } = useGetReminders();
  const { isListening, startListening, stopListening, transcript, speak } = useVoice();

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getGetRemindersQueryKey() });

  const { mutate: create } = useCreateReminder({ mutation: { onSuccess: (data) => { invalidate(); setIsAdding(false); setTitle(""); setDescription(""); setTime(""); setAutoChain(false); speak(`Reminder set: ${data.title}`, 'confident'); } } });
  const { mutate: update } = useUpdateReminder({ mutation: { onSuccess: invalidate } });
  const { mutate: remove } = useDeleteReminder({ mutation: { onSuccess: invalidate } });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !time) return;
    create({ data: { title, description: description || undefined, reminderTime: new Date(time).toISOString(), urgency, autoChain } });
  };

  const handleSnooze = (id: number, mins: string) => {
    const m = parseInt(mins);
    if (!m || m <= 0) return;
    update({ id, data: { snoozeMinutes: m } });
    speak(`Reminder snoozed for ${m} minutes.`, "neutral");
  };

  const handleDismiss = (id: number) => {
    update({ id, data: { status: "dismissed" } });
    speak("Reminder dismissed.", "neutral");
  };

  const handleSpeak = (reminder: typeof reminders[0]) => {
    const urgencyTone = { low: "calm_slow", medium: "neutral", high: "confident", critical: "urgent" }[reminder.urgency] || "neutral";
    speak(`Reminder: ${reminder.title}. Scheduled for ${new Date(reminder.reminderTime).toLocaleString()}.`, urgencyTone);
  };

  const handleMicToggle = () => {
    if (isListening) stopListening();
    else startListening();
  };

  // Fill title from transcript
  if (transcript && isListening && !title.includes(transcript)) {
    setTitle(transcript);
  }

  const activeReminders = reminders.filter(r => r.status === 'pending' || r.status === 'snoozed');
  const pastReminders = reminders.filter(r => r.status === 'dismissed' || r.status === 'triggered');

  return (
    <Layout>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-4xl font-display font-bold mb-2">Intelligent Reminders</h1>
          <p className="text-muted-foreground text-lg">Synaptica adapts spoken tone based on urgency level.</p>
        </div>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="px-6 py-3 bg-primary text-primary-foreground rounded-full font-bold shadow-[0_0_15px_rgba(0,255,255,0.3)] hover:bg-primary/90 transition-all flex items-center gap-2"
        >
          <Plus className="w-5 h-5" /> New Reminder
        </button>
      </div>

      {/* Add form */}
      <AnimatePresence>
        {isAdding && (
          <motion.form
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            onSubmit={handleAdd}
            className="glass-panel p-6 rounded-2xl mb-8 border border-primary/30"
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-medium text-primary">Create Voice Reminder</h3>
              <button type="button" onClick={() => setIsAdding(false)}><X className="w-5 h-5 text-muted-foreground hover:text-white" /></button>
            </div>

            {/* Title + mic */}
            <div className="flex gap-2 mb-4">
              <button type="button" onClick={handleMicToggle}
                className={`p-3 rounded-xl shrink-0 transition-all ${isListening ? 'bg-destructive/20 text-destructive border border-destructive/50 animate-pulse' : 'bg-white/5 hover:bg-white/10 border border-white/10 text-muted-foreground'}`}>
                {isListening ? <Square className="w-5 h-5 fill-current" /> : <Mic className="w-5 h-5" />}
              </button>
              <input required value={title} onChange={e => setTitle(e.target.value)}
                className="flex-1 bg-black/40 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-primary/50"
                placeholder={isListening ? "Listening..." : "What to remind you about?"} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">When?</label>
                <input type="datetime-local" required value={time} onChange={e => setTime(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-primary/50 [color-scheme:dark]" />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Urgency Level</label>
                <select value={urgency} onChange={(e: any) => setUrgency(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-primary/50 appearance-none">
                  <option value="low">Low — Gentle tone</option>
                  <option value="medium">Medium — Standard</option>
                  <option value="high">High — Firm tone</option>
                  <option value="critical">Critical — Urgent voice</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Note (optional)</label>
                <input value={description} onChange={e => setDescription(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-primary/50"
                  placeholder="Extra context..." />
              </div>
            </div>

            <div className="flex items-center gap-3 mb-4">
              <input type="checkbox" id="autoChain" checked={autoChain} onChange={e => setAutoChain(e.target.checked)}
                className="w-4 h-4 accent-primary" />
              <label htmlFor="autoChain" className="text-sm text-muted-foreground cursor-pointer">
                Auto-chain related reminders (e.g. exam → revision → sleep reminders)
              </label>
            </div>

            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setIsAdding(false)} className="px-5 py-2 text-muted-foreground hover:text-white text-sm">Cancel</button>
              <button type="submit" className="px-6 py-2 bg-primary text-primary-foreground rounded-xl font-bold text-sm hover:shadow-[0_0_15px_rgba(0,255,255,0.4)] transition-all">
                Set Reminder
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Active reminders */}
      {activeReminders.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <AlarmClock className="w-5 h-5 text-primary" /> Active Reminders ({activeReminders.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeReminders.map(rem => (
              <motion.div key={rem.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="glass-panel p-6 rounded-2xl relative overflow-hidden group">
                {rem.urgency === 'critical' && <div className="absolute inset-0 bg-destructive/10 animate-pulse pointer-events-none" />}

                <div className="flex justify-between items-start mb-4 relative z-10">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center border ${urgencyColors[rem.urgency as Urgency] || urgencyColors.medium}`}>
                    <Bell className="w-5 h-5" />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleSpeak(rem)} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-primary transition-all" title="Hear reminder">
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => remove({ id: rem.id })} className="p-1.5 rounded-lg bg-white/5 hover:bg-destructive/20 text-muted-foreground hover:text-destructive transition-all" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <h3 className="text-lg font-medium text-white mb-1 relative z-10">{rem.title}</h3>
                {rem.description && <p className="text-sm text-muted-foreground mb-2 relative z-10">{rem.description}</p>}

                <div className="flex flex-col gap-2 mt-3 relative z-10">
                  <div className="flex items-center gap-2 text-sm text-gray-300 bg-black/40 p-2 rounded-lg border border-white/5">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    {new Date(rem.reminderTime).toLocaleString()}
                  </div>
                  <div className={`flex items-center gap-2 text-sm p-2 rounded-lg border ${urgencyColors[rem.urgency as Urgency] || urgencyColors.medium}`}>
                    <Zap className="w-4 h-4" />
                    <span className="capitalize">{rem.urgency}</span> priority
                    {rem.status === 'snoozed' && <span className="ml-auto text-xs opacity-70">Snoozed</span>}
                  </div>
                </div>

                {/* Snooze + Dismiss controls */}
                <div className="mt-4 flex gap-2 relative z-10">
                  <div className="flex gap-1 flex-1">
                    <input
                      type="number"
                      value={snoozeMinutes[rem.id] || ""}
                      onChange={e => setSnoozeMinutes(prev => ({ ...prev, [rem.id]: e.target.value }))}
                      placeholder="mins"
                      min="1"
                      className="w-16 bg-black/40 border border-white/10 rounded-lg px-2 py-1.5 text-white text-xs focus:outline-none focus:border-primary/50"
                    />
                    <button
                      onClick={() => handleSnooze(rem.id, snoozeMinutes[rem.id] || "10")}
                      className="flex-1 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-muted-foreground hover:text-white hover:bg-white/10 transition-all"
                    >
                      Snooze
                    </button>
                  </div>
                  <button
                    onClick={() => handleDismiss(rem.id)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs hover:bg-emerald-500/20 transition-all flex items-center gap-1"
                  >
                    <CheckCircle className="w-3.5 h-3.5" /> Done
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Past reminders */}
      {pastReminders.length > 0 && (
        <div>
          <h2 className="text-lg font-bold text-muted-foreground mb-4">Completed Reminders</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pastReminders.map(rem => (
              <div key={rem.id} className="p-4 rounded-xl bg-white/3 border border-white/5 opacity-50 flex justify-between items-center">
                <div>
                  <p className="text-sm text-white line-through">{rem.title}</p>
                  <p className="text-xs text-muted-foreground">{new Date(rem.reminderTime).toLocaleDateString()}</p>
                </div>
                <button onClick={() => remove({ id: rem.id })} className="text-muted-foreground hover:text-destructive">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {reminders.length === 0 && (
        <div className="text-center py-20 text-muted-foreground">
          <Bell className="w-16 h-16 mx-auto mb-4 opacity-20" />
          <h3 className="text-xl font-medium text-white mb-2">No reminders yet</h3>
          <p>Add your first reminder to get started.</p>
        </div>
      )}
    </Layout>
  );
}
