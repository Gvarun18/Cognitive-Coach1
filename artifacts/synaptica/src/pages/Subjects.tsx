import { useGetSubjects, useCreateSubject, getGetSubjectsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { BookOpen, TrendingUp, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";

export default function Subjects() {
  const { data: subjects = [] } = useGetSubjects();
  const queryClient = useQueryClient();
  const [newSub, setNewSub] = useState("");
  
  const { mutate: create } = useCreateSubject({ 
    mutation: { 
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetSubjectsQueryKey() });
        setNewSub("");
      } 
    }
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if(newSub) create({ data: { name: newSub } });
  }

  return (
    <Layout>
      <div className="mb-8 flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-display font-bold mb-2">Knowledge Hub</h1>
          <p className="text-muted-foreground text-lg">Multi-subject confidence tracking.</p>
        </div>
        
        <form onSubmit={handleAdd} className="flex gap-2">
          <input 
            value={newSub}
            onChange={e => setNewSub(e.target.value)}
            placeholder="Add new subject..." 
            className="bg-card border border-white/10 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-primary"
          />
          <button type="submit" className="px-4 py-2 bg-primary text-primary-foreground rounded-xl font-bold">Add</button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {subjects.map((sub, i) => (
          <motion.div 
            key={sub.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="glass-panel p-6 rounded-2xl flex flex-col"
          >
            <div className="flex justify-between items-start mb-6">
              <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center text-primary border border-primary/30">
                <BookOpen className="w-6 h-6" />
              </div>
              <div className="text-right">
                <div className="text-2xl font-display font-bold text-white">{sub.confidenceScore}%</div>
                <div className="text-xs text-muted-foreground uppercase tracking-wider">Confidence</div>
              </div>
            </div>
            
            <h3 className="text-2xl font-display font-bold text-white mb-6">{sub.name}</h3>
            
            <div className="space-y-4 mb-6 flex-1">
              <div>
                <div className="flex justify-between text-sm mb-1 text-muted-foreground">
                  <span>Mastery Level</span>
                  <span>{sub.confidenceScore}%</span>
                </div>
                <div className="h-2 w-full bg-black/40 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-secondary to-primary" style={{ width: `${sub.confidenceScore}%` }} />
                </div>
              </div>
              
              <div className="flex items-center gap-2 text-sm text-gray-300">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                {Math.floor(sub.totalStudyMinutes / 60)}h {sub.totalStudyMinutes % 60}m studied
              </div>
            </div>

            {sub.weakAreas && sub.weakAreas.length > 0 && (
              <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-sm">
                <div className="flex items-center gap-2 text-destructive font-medium mb-2">
                  <AlertTriangle className="w-4 h-4" /> Weak Areas to Review
                </div>
                <ul className="list-disc list-inside pl-4 text-gray-300">
                  {sub.weakAreas.map(area => <li key={area}>{area}</li>)}
                </ul>
              </div>
            )}
          </motion.div>
        ))}
      </div>
    </Layout>
  );
}
