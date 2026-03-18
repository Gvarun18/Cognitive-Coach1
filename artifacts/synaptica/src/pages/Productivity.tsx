import { useGetProductivityStats, useGetWeeklyReport } from "@workspace/api-client-react";
import { Layout } from "@/components/Layout";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Activity, Flame, Target, Trophy, Brain } from "lucide-react";
import { motion } from "framer-motion";

export default function Productivity() {
  const { data: stats } = useGetProductivityStats({ period: 'week' });
  const { data: report } = useGetWeeklyReport();

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-4xl font-display font-bold mb-2">Productivity Insights</h1>
        <p className="text-muted-foreground text-lg">Analyze your cognitive performance and focus trends.</p>
      </div>

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard icon={Flame} label="Current Streak" value={`${stats.streakDays} Days`} color="text-orange-500" />
          <StatCard icon={Target} label="Productivity Score" value={stats.productivityScore} color="text-primary" />
          <StatCard icon={Activity} label="Focus Minutes" value={stats.totalFocusMinutes} color="text-secondary" />
          <StatCard icon={Trophy} label="Tasks Completed" value={`${stats.tasksCompleted}/${stats.tasksTotal}`} color="text-emerald-400" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl">
          <h3 className="text-xl font-display font-bold mb-6">Focus Trend (This Week)</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.dailyBreakdown || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorFocus" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="date" stroke="rgba(255,255,255,0.3)" tick={{fill: 'rgba(255,255,255,0.5)'}} tickFormatter={val => val.split('-')[2]} />
                <YAxis stroke="rgba(255,255,255,0.3)" tick={{fill: 'rgba(255,255,255,0.5)'}} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px' }}
                  itemStyle={{ color: 'hsl(var(--foreground))' }}
                />
                <Area type="monotone" dataKey="focusMinutes" stroke="hsl(var(--primary))" strokeWidth={3} fillOpacity={1} fill="url(#colorFocus)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel p-6 rounded-2xl flex flex-col">
          <h3 className="text-xl font-display font-bold mb-6">Weekly Report</h3>
          {report ? (
            <div className="flex-1 flex flex-col space-y-6">
              <div className="p-4 rounded-xl bg-gradient-to-br from-secondary/20 to-primary/10 border border-white/5 relative overflow-hidden">
                <Brain className="absolute -right-4 -bottom-4 w-24 h-24 opacity-10 text-white" />
                <h4 className="font-medium text-white mb-2 relative z-10">AI Synthesis</h4>
                <p className="text-sm text-gray-300 leading-relaxed relative z-10">{report.spokenReport}</p>
              </div>
              
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wider">Top Subjects</h4>
                <div className="flex flex-wrap gap-2">
                  {report.topSubjects.map(sub => (
                    <span key={sub} className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-sm">
                      {sub}
                    </span>
                  ))}
                </div>
              </div>
              
              <div className="mt-auto pt-4 border-t border-white/5">
                <h4 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wider">Recommendations</h4>
                <ul className="space-y-2 text-sm text-gray-300">
                  {report.recommendations.map((rec, i) => (
                    <li key={i} className="flex gap-2"><span className="text-primary">•</span> {rec}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
             <div className="flex-1 flex items-center justify-center text-muted-foreground">Loading report...</div>
          )}
        </div>
      </div>
    </Layout>
  );
}

function StatCard({ icon: Icon, label, value, color }: any) {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="glass-panel p-6 rounded-2xl flex items-center gap-4 group"
    >
      <div className={`p-4 rounded-xl bg-black/40 border border-white/5 ${color} group-hover:scale-110 transition-transform`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <p className="text-sm text-muted-foreground font-medium">{label}</p>
        <p className="text-2xl font-display font-bold text-white">{value}</p>
      </div>
    </motion.div>
  );
}
