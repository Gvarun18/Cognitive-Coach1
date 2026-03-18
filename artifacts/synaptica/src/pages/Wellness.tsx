import { useGetWellnessStatus, useLogStressEvent, getGetWellnessStatusQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { Heart, Activity, ShieldAlert, Coffee } from "lucide-react";
import { motion } from "framer-motion";

export default function Wellness() {
  const { data: wellness } = useGetWellnessStatus();
  const queryClient = useQueryClient();
  const { mutate: logStress } = useLogStressEvent({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetWellnessStatusQueryKey() }) }
  });

  const getRiskColor = (risk: string) => {
    switch(risk) {
      case 'low': return 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';
      case 'medium': return 'text-orange-400 border-orange-500/30 bg-orange-500/10';
      case 'high': 
      case 'critical': return 'text-destructive border-destructive/30 bg-destructive/10';
      default: return 'text-primary border-primary/30 bg-primary/10';
    }
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto mt-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-display font-bold mb-4">Burnout & Wellness Guard</h1>
          <p className="text-muted-foreground text-lg">Synaptica monitors your cognitive load to prevent burnout.</p>
        </div>

        {wellness && (
          <div className="space-y-8">
            <motion.div 
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="glass-panel p-8 rounded-3xl relative overflow-hidden text-center"
            >
              {wellness.burnoutRisk === 'high' && <div className="absolute inset-0 bg-destructive/10 animate-pulse" />}
              <div className="relative z-10 flex flex-col items-center">
                <Heart className={`w-16 h-16 mb-4 ${wellness.burnoutRisk === 'high' ? 'text-destructive' : 'text-primary'}`} />
                <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-widest mb-2">Current System Status</h2>
                
                <div className={`px-6 py-2 rounded-full border mb-6 text-xl font-bold capitalize tracking-wider ${getRiskColor(wellness.burnoutRisk)}`}>
                  {wellness.burnoutRisk} Risk
                </div>

                <div className="w-full max-w-md">
                  <div className="flex justify-between text-sm mb-2 text-muted-foreground">
                    <span>Cognitive Stress Load</span>
                    <span>{wellness.stressLevel} / 10</span>
                  </div>
                  <div className="h-3 w-full bg-black/40 rounded-full overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-1000 ${wellness.stressLevel > 7 ? 'bg-destructive' : 'bg-gradient-to-r from-emerald-400 to-orange-400'}`} 
                      style={{ width: `${(wellness.stressLevel / 10) * 100}%` }} 
                    />
                  </div>
                </div>
              </div>
            </motion.div>

            {wellness.interventionMessage && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                className="p-6 rounded-2xl bg-destructive/20 border border-destructive/50 flex gap-4 items-start"
              >
                <ShieldAlert className="w-8 h-8 text-destructive shrink-0" />
                <div>
                  <h3 className="text-xl font-bold text-destructive mb-2">System Intervention Required</h3>
                  <p className="text-white text-lg">{wellness.interventionMessage}</p>
                </div>
              </motion.div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="glass-panel p-6 rounded-2xl">
                <h3 className="text-xl font-display font-bold mb-4 flex items-center gap-2">
                  <Activity className="text-secondary" /> Manual Stress Override
                </h3>
                <p className="text-sm text-muted-foreground mb-6">Feeling overwhelmed but the system hasn't detected it? Log a stress event to trigger recovery protocols.</p>
                
                <div className="flex gap-2">
                  {[3, 5, 8].map(level => (
                    <button 
                      key={level}
                      onClick={() => logStress({ data: { level } })}
                      className="flex-1 py-3 rounded-xl border border-white/10 hover:bg-white/10 transition-colors font-medium"
                    >
                      Log Level {level}
                    </button>
                  ))}
                </div>
              </div>

              <div className="glass-panel p-6 rounded-2xl">
                <h3 className="text-xl font-display font-bold mb-4 flex items-center gap-2">
                  <Coffee className="text-emerald-400" /> Recovery Protocols
                </h3>
                <ul className="space-y-3">
                  {wellness.recoveryActivities.map((act, i) => (
                    <li key={i} className="flex items-center gap-3 p-3 rounded-xl bg-black/40 border border-white/5 text-gray-300">
                      <div className="w-2 h-2 rounded-full bg-emerald-400" /> {act}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
