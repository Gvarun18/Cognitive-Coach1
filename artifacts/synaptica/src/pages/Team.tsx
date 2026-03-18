import { useGetTeamMembers, useGetTeamBriefing, useTeamCheckin, getGetTeamMembersQueryKey, getGetTeamBriefingQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { Users, AlertTriangle, MessageSquare, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";

export default function Team() {
  const { data: members = [] } = useGetTeamMembers();
  const { data: briefing } = useGetTeamBriefing();
  const queryClient = useQueryClient();
  const [updateText, setUpdateText] = useState("");

  const { mutate: checkin, isPending } = useTeamCheckin({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetTeamMembersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetTeamBriefingQueryKey() });
        setUpdateText("");
      }
    }
  });

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-4xl font-display font-bold mb-2">Group Study Coordinator</h1>
        <p className="text-muted-foreground text-lg">AI-synthesized team synchronization and workload balancing.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Briefing Card */}
          {briefing && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-panel p-8 rounded-3xl relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-5">
                <Users className="w-32 h-32" />
              </div>
              <h2 className="text-2xl font-display font-bold mb-6 text-white relative z-10">Synthesized Team Briefing</h2>
              <p className="text-lg leading-relaxed text-gray-300 relative z-10 mb-8">
                "{briefing.synthesizedBriefing}"
              </p>

              {briefing.workloadAlerts.length > 0 && (
                <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/30 mb-6">
                  <h4 className="flex items-center gap-2 text-destructive font-bold mb-2">
                    <AlertTriangle className="w-5 h-5" /> Workload Imbalance Detected
                  </h4>
                  <ul className="list-disc pl-5 text-destructive-foreground">
                    {briefing.workloadAlerts.map((alert, i) => <li key={i}>{alert}</li>)}
                  </ul>
                </div>
              )}
            </motion.div>
          )}

          {/* Members List */}
          <div className="glass-panel p-6 rounded-2xl">
            <h3 className="text-xl font-display font-bold mb-6">Team Members</h3>
            <div className="space-y-4">
              {members.map(member => (
                <div key={member.id} className="p-4 rounded-xl bg-black/40 border border-white/5 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center font-bold text-primary border border-primary/30">
                      {member.name.charAt(0)}
                    </div>
                    <div>
                      <div className="font-bold text-white">{member.name}</div>
                      <div className="text-xs text-muted-foreground">{member.role || 'Member'}</div>
                    </div>
                  </div>
                  
                  <div className="w-48">
                    <div className="flex justify-between text-xs text-muted-foreground mb-1">
                      <span>Workload</span>
                      <span className={member.status === 'overloaded' ? 'text-destructive' : ''}>{member.workloadPercentage}%</span>
                    </div>
                    <div className="h-2 w-full bg-black/60 rounded-full overflow-hidden">
                      <div 
                        className={`h-full ${member.status === 'overloaded' ? 'bg-destructive' : 'bg-primary'}`} 
                        style={{ width: `${member.workloadPercentage}%` }} 
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Check-in Sidebar */}
        <div className="glass-panel p-6 rounded-2xl h-fit">
          <h3 className="text-xl font-display font-bold mb-4 flex items-center gap-2">
            <MessageSquare className="text-primary" /> Daily Check-in
          </h3>
          <p className="text-sm text-muted-foreground mb-6">Speak or type your update to sync with the team.</p>
          
          <textarea 
            value={updateText}
            onChange={(e) => setUpdateText(e.target.value)}
            placeholder="I finished physics, starting math now..."
            className="w-full h-32 bg-black/40 border border-white/10 rounded-xl p-4 text-white focus:outline-none focus:border-primary/50 resize-none mb-4"
          />
          
          <button 
            onClick={() => checkin({ data: { memberId: members[0]?.id || 1, update: updateText }})}
            disabled={!updateText.trim() || isPending}
            className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-bold hover:shadow-[0_0_15px_rgba(0,255,255,0.4)] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-5 h-5" /> Submit Update
          </button>
        </div>
      </div>
    </Layout>
  );
}
