import { useGetTeamMembers, useGetTeamBriefing, useTeamCheckin, useAddTeamMember, getGetTeamMembersQueryKey, getGetTeamBriefingQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { Users, AlertTriangle, MessageSquare, CheckCircle2, Plus, Volume2, Mic, Square, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import { useVoice } from "@/hooks/use-voice";

export default function Team() {
  const { data: members = [] } = useGetTeamMembers();
  const { data: briefing } = useGetTeamBriefing();
  const queryClient = useQueryClient();

  const [updateText, setUpdateText] = useState("");
  const [selectedMemberId, setSelectedMemberId] = useState<number | undefined>(undefined);
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberRole, setNewMemberRole] = useState("");
  const [myName, setMyName] = useState(() => localStorage.getItem('synaptica_name') || "");

  const { speak, isListening, startListening, stopListening, transcript } = useVoice();

  // Set active member
  useEffect(() => {
    if (!selectedMemberId && members.length > 0) {
      setSelectedMemberId(members[0].id);
    }
  }, [members, selectedMemberId]);

  // Sync voice to checkin
  useEffect(() => {
    if (transcript) setUpdateText(transcript);
  }, [transcript]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getGetTeamMembersQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetTeamBriefingQueryKey() });
  };

  const { mutate: checkin, isPending } = useTeamCheckin({
    mutation: {
      onSuccess: () => {
        invalidate();
        setUpdateText("");
        speak("Team update submitted. Synaptica will sync your progress with the group.", "confident");
      }
    }
  });

  const { mutate: addMember, isPending: addingMember } = useAddTeamMember({
    mutation: {
      onSuccess: () => {
        invalidate();
        setIsAddingMember(false);
        setNewMemberName("");
        setNewMemberRole("");
        speak(`${newMemberName} has been added to the team.`, "confident");
      }
    }
  });

  const handleCheckin = () => {
    if (!updateText.trim()) return;
    const memberId = selectedMemberId || members[0]?.id;
    if (!memberId) { alert("Please add a team member first."); return; }
    checkin({ data: { memberId, update: updateText.trim() } });
    if (isListening) stopListening();
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    addMember({ data: { name: newMemberName.trim(), role: newMemberRole || undefined } });
  };

  const handleSpeakBriefing = () => {
    if (briefing?.synthesizedBriefing) {
      speak(briefing.synthesizedBriefing, "confident");
    }
  };

  const workloadColor = (pct: number, status: string) => {
    if (status === 'overloaded') return 'bg-destructive';
    if (pct > 75) return 'bg-orange-400';
    if (pct > 50) return 'bg-yellow-400';
    return 'bg-primary';
  };

  return (
    <Layout>
      <div className="mb-8 flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-display font-bold mb-2">Group Study Coordinator</h1>
          <p className="text-muted-foreground text-lg">AI-synthesized team synchronization and workload balancing.</p>
        </div>
        <button
          onClick={() => setIsAddingMember(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary/20 text-primary border border-primary/50 hover:bg-primary/30 transition-all text-sm font-bold"
        >
          <Plus className="w-4 h-4" /> Add Member
        </button>
      </div>

      {/* Add member modal */}
      <AnimatePresence>
        {isAddingMember && (
          <motion.form
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onSubmit={handleAddMember}
            className="glass-panel p-6 rounded-2xl mb-8 border border-primary/30"
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-primary">Add Team Member</h3>
              <button type="button" onClick={() => setIsAddingMember(false)}><X className="w-5 h-5 text-muted-foreground hover:text-white" /></button>
            </div>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Name *</label>
                <input required value={newMemberName} onChange={e => setNewMemberName(e.target.value)}
                  placeholder="e.g. Alex"
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-primary/50" />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Role / Subject</label>
                <input value={newMemberRole} onChange={e => setNewMemberRole(e.target.value)}
                  placeholder="e.g. Physics lead"
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-primary/50" />
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setIsAddingMember(false)} className="px-5 py-2 text-muted-foreground hover:text-white text-sm">Cancel</button>
              <button type="submit" disabled={addingMember} className="px-6 py-2 bg-primary text-primary-foreground rounded-xl font-bold text-sm disabled:opacity-50 hover:shadow-[0_0_15px_rgba(0,255,255,0.3)] transition-all">
                Add to Team
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Team Briefing */}
          {briefing && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-panel p-8 rounded-3xl relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-5"><Users className="w-32 h-32" /></div>
              <div className="flex justify-between items-start mb-4 relative z-10">
                <h2 className="text-2xl font-display font-bold text-white">Synthesized Team Briefing</h2>
                <button onClick={handleSpeakBriefing}
                  className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-muted-foreground hover:text-primary hover:border-primary/30 transition-all text-sm">
                  <Volume2 className="w-4 h-4" /> Speak
                </button>
              </div>
              <p className="text-lg leading-relaxed text-gray-300 relative z-10 mb-6">"{briefing.synthesizedBriefing}"</p>

              {briefing.workloadAlerts.length > 0 && (
                <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/30 relative z-10">
                  <h4 className="flex items-center gap-2 text-destructive font-bold mb-2">
                    <AlertTriangle className="w-5 h-5" /> Workload Imbalance Detected
                  </h4>
                  <ul className="list-disc pl-5 text-gray-300 space-y-1">
                    {briefing.workloadAlerts.map((alert, i) => <li key={i} className="text-sm">{alert}</li>)}
                  </ul>
                </div>
              )}
            </motion.div>
          )}

          {/* Members */}
          <div className="glass-panel p-6 rounded-2xl">
            <h3 className="text-xl font-display font-bold mb-6">Team Members ({members.length})</h3>
            {members.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Users className="w-16 h-16 mx-auto mb-4 opacity-20" />
                <p>No team members yet. Add your first member!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {members.map(member => (
                  <button
                    key={member.id}
                    onClick={() => setSelectedMemberId(member.id)}
                    className={`w-full p-4 rounded-xl border flex items-center justify-between transition-all ${selectedMemberId === member.id ? 'border-primary/50 bg-primary/5' : 'bg-black/40 border-white/5 hover:border-white/10'}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center font-bold text-primary border border-primary/30 text-sm shrink-0">
                        {member.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="text-left">
                        <div className="font-bold text-white">{member.name}</div>
                        <div className="text-xs text-muted-foreground">{member.role || 'Study Member'}</div>
                        {member.lastUpdate && <div className="text-xs text-muted-foreground italic mt-0.5">"{member.lastUpdate}"</div>}
                      </div>
                    </div>

                    <div className="w-48 text-right">
                      <div className="flex justify-between text-xs text-muted-foreground mb-1">
                        <span>Workload</span>
                        <span className={member.status === 'overloaded' ? 'text-destructive font-bold' : ''}>{member.workloadPercentage}%</span>
                      </div>
                      <div className="h-2 w-full bg-black/60 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 ${workloadColor(member.workloadPercentage, member.status)}`}
                          style={{ width: `${member.workloadPercentage}%` }}
                        />
                      </div>
                      {member.status === 'overloaded' && <span className="text-xs text-destructive">Overloaded!</span>}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Check-in Sidebar */}
        <div className="glass-panel p-6 rounded-2xl h-fit">
          <h3 className="text-xl font-display font-bold mb-2 flex items-center gap-2">
            <MessageSquare className="text-primary" /> Daily Check-in
          </h3>
          <p className="text-sm text-muted-foreground mb-4">Speak or type your progress update.</p>

          {/* Who is checking in */}
          {members.length > 0 && (
            <div className="mb-4">
              <label className="block text-xs text-muted-foreground mb-1">Checking in as:</label>
              <select
                value={selectedMemberId || ""}
                onChange={e => setSelectedMemberId(Number(e.target.value))}
                className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-white text-sm focus:outline-none focus:border-primary/50 appearance-none"
              >
                {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
          )}

          {/* Voice mic button */}
          <button
            onClick={isListening ? stopListening : startListening}
            className={`w-full py-2.5 rounded-xl mb-3 flex items-center justify-center gap-2 text-sm font-medium transition-all border ${isListening ? 'bg-destructive/20 text-destructive border-destructive/50 animate-pulse' : 'bg-white/5 border-white/10 text-muted-foreground hover:text-white hover:bg-white/10'}`}
          >
            {isListening ? <><Square className="w-4 h-4 fill-current" /> Stop Voice</> : <><Mic className="w-4 h-4" /> Speak Update</>}
          </button>

          <textarea
            value={updateText}
            onChange={(e) => setUpdateText(e.target.value)}
            placeholder="I finished physics, starting math now..."
            className="w-full h-28 bg-black/40 border border-white/10 rounded-xl p-4 text-white focus:outline-none focus:border-primary/50 resize-none mb-4 text-sm"
          />

          <button
            onClick={handleCheckin}
            disabled={!updateText.trim() || isPending || members.length === 0}
            className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-bold hover:shadow-[0_0_15px_rgba(0,255,255,0.4)] transition-all disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
          >
            <CheckCircle2 className="w-4 h-4" /> {isPending ? "Submitting..." : "Submit Update"}
          </button>

          {members.length === 0 && (
            <p className="text-xs text-muted-foreground text-center mt-3">Add a team member first to check in.</p>
          )}
        </div>
      </div>
    </Layout>
  );
}
