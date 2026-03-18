import { useState } from "react";
import { useGetReminders, useCreateReminder, useUpdateReminder, useDeleteReminder, getGetRemindersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { Bell, Plus, Trash2, Clock, Zap } from "lucide-react";
import { motion } from "framer-motion";

export default function Reminders() {
  const [isAdding, setIsAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const [urgency, setUrgency] = useState<"low"|"medium"|"high"|"critical">("medium");

  const queryClient = useQueryClient();
  const { data: reminders = [] } = useGetReminders();
  
  const invalidate = () => queryClient.invalidateQueries({ queryKey: getGetRemindersQueryKey() });
  
  const { mutate: create } = useCreateReminder({ mutation: { onSuccess: () => { invalidate(); setIsAdding(false); setTitle(""); } }});
  const { mutate: remove } = useDeleteReminder({ mutation: { onSuccess: invalidate }});
  
  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !time) return;
    create({ data: { title, reminderTime: new Date(time).toISOString(), urgency } });
  };

  return (
    <Layout>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-4xl font-display font-bold mb-2">Intelligent Reminders</h1>
          <p className="text-muted-foreground text-lg">Synaptica adapts tone based on urgency.</p>
        </div>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="px-6 py-3 bg-primary text-primary-foreground rounded-full font-bold shadow-[0_0_15px_rgba(0,255,255,0.4)] hover:bg-primary/90 transition-all flex items-center gap-2"
        >
          <Plus className="w-5 h-5" /> New Reminder
        </button>
      </div>

      {isAdding && (
        <motion.form 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleAdd}
          className="glass-panel p-6 rounded-2xl mb-8 border-primary/30"
        >
          <h3 className="text-xl font-medium mb-4">Create Voice Reminder</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div>
              <label className="block text-sm text-muted-foreground mb-2">What to remind?</label>
              <input required value={title} onChange={e=>setTitle(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-primary/50" placeholder="e.g. Study for physics..." />
            </div>
            <div>
              <label className="block text-sm text-muted-foreground mb-2">When?</label>
              <input type="datetime-local" required value={time} onChange={e=>setTime(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-primary/50 [color-scheme:dark]" />
            </div>
            <div>
              <label className="block text-sm text-muted-foreground mb-2">Urgency</label>
              <select value={urgency} onChange={(e: any)=>setUrgency(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-primary/50 appearance-none">
                <option value="low">Low (Gentle tone)</option>
                <option value="medium">Medium (Standard tone)</option>
                <option value="high">High (Firm tone)</option>
                <option value="critical">Critical (Urgent tone)</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setIsAdding(false)} className="px-6 py-2 text-muted-foreground hover:text-white">Cancel</button>
            <button type="submit" className="px-6 py-2 bg-primary text-primary-foreground rounded-xl font-bold">Set Reminder</button>
          </div>
        </motion.form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {reminders.map(rem => (
          <motion.div key={rem.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-panel p-6 rounded-2xl relative overflow-hidden group">
            {rem.urgency === 'critical' && <div className="absolute inset-0 bg-destructive/10 animate-pulse pointer-events-none" />}
            
            <div className="flex justify-between items-start mb-4 relative z-10">
              <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                <Bell className={`w-5 h-5 ${rem.urgency === 'critical' ? 'text-destructive' : 'text-primary'}`} />
              </div>
              <button onClick={() => remove({ id: rem.id })} className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all">
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
            
            <h3 className="text-xl font-medium text-white mb-2 relative z-10">{rem.title}</h3>
            
            <div className="flex flex-col gap-2 mt-4 relative z-10">
              <div className="flex items-center gap-2 text-sm text-gray-300 bg-black/40 p-2 rounded-lg border border-white/5">
                <Clock className="w-4 h-4 text-muted-foreground" />
                {new Date(rem.reminderTime).toLocaleString()}
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-300 bg-black/40 p-2 rounded-lg border border-white/5">
                <Zap className="w-4 h-4 text-muted-foreground" />
                Urgency: <span className="capitalize">{rem.urgency}</span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </Layout>
  );
}
