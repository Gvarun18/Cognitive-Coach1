import { useState, useEffect } from "react";
import { useGetTasks, useCreateTask, useUpdateTask, useDeleteTask, getGetTasksQueryKey, getGetDailySummaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Mic, CheckCircle2, Clock, AlertCircle, Trash2, BookOpen, Volume2, Square, X } from "lucide-react";
import { useVoice } from "@/hooks/use-voice";

type Priority = "low" | "medium" | "high" | "urgent";

export default function Tasks() {
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [isAdding, setIsAdding] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState<Priority>("medium");
  const [newTaskSubject, setNewTaskSubject] = useState("");
  const [newTaskDueDate, setNewTaskDueDate] = useState("");
  const [newTaskMinutes, setNewTaskMinutes] = useState("");

  const queryClient = useQueryClient();
  const { data: tasks = [], isLoading } = useGetTasks();

  const invalidateTasks = () => {
    queryClient.invalidateQueries({ queryKey: getGetTasksQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDailySummaryQueryKey() });
  };

  const { mutate: createTask } = useCreateTask({ mutation: { onSuccess: invalidateTasks } });
  const { mutate: updateTask } = useUpdateTask({ mutation: { onSuccess: invalidateTasks } });
  const { mutate: deleteTask } = useDeleteTask({ mutation: { onSuccess: invalidateTasks } });

  const { isListening, transcript, startListening, stopListening, speak, isSpeaking } = useVoice();

  // Sync voice transcript to task title field
  useEffect(() => {
    if (transcript && isAdding) setNewTaskTitle(transcript);
  }, [transcript, isAdding]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    createTask({
      data: {
        title: newTaskTitle.trim(),
        priority: newTaskPriority,
        subject: newTaskSubject || undefined,
        dueDate: newTaskDueDate ? new Date(newTaskDueDate).toISOString() : undefined,
        estimatedMinutes: newTaskMinutes ? parseInt(newTaskMinutes) : undefined,
      }
    });
    setNewTaskTitle("");
    setNewTaskPriority("medium");
    setNewTaskSubject("");
    setNewTaskDueDate("");
    setNewTaskMinutes("");
    setIsAdding(false);
    if (isListening) stopListening();
    speak("Task added successfully!", "confident");
  };

  const handleVoiceMic = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const toggleTaskStatus = (task: typeof tasks[0]) => {
    const newStatus = task.status === 'completed' ? 'pending' : 'completed';
    updateTask({ id: task.id, data: { status: newStatus } });
    if (newStatus === 'completed') {
      speak(`Great job! Task marked as complete.`, "confident");
    }
  };

  const handleSpeakDailySummary = () => {
    const completed = tasks.filter(t => t.status === 'completed').length;
    const pending = tasks.filter(t => t.status === 'pending').length;
    const urgent = tasks.filter(t => t.priority === 'urgent' && t.status !== 'completed').length;
    const msg = `You have ${tasks.length} tasks total. ${completed} completed, ${pending} pending. ${urgent > 0 ? `${urgent} are urgent and need your attention.` : 'No urgent tasks right now.'}`;
    speak(msg, "confident");
  };

  const filteredTasks = tasks.filter(t => {
    if (filter === 'pending') return t.status === 'pending' || t.status === 'in_progress';
    if (filter === 'completed') return t.status === 'completed';
    return true;
  });

  const priorityColors: Record<Priority, string> = {
    urgent: 'bg-destructive/20 text-destructive border-destructive/30',
    high: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    medium: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    low: 'bg-white/10 text-gray-300 border-white/20',
  };

  return (
    <Layout>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-4xl font-display font-bold">Voice Task Manager</h1>
          <p className="text-muted-foreground">Manage your study workflow by voice or keyboard.</p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleSpeakDailySummary}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-muted-foreground hover:text-primary hover:border-primary/30 transition-all text-sm"
          >
            <Volume2 className="w-4 h-4" /> Daily Summary
          </button>

          <div className="flex gap-2 p-1 glass-panel rounded-full">
            {(['all', 'pending', 'completed'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-5 py-2 rounded-full text-sm font-medium transition-all ${filter === f ? 'bg-primary text-primary-foreground shadow-[0_0_15px_rgba(0,255,255,0.3)]' : 'hover:bg-white/5 text-muted-foreground'}`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Add Task Form */}
      <div className="mb-8">
        <AnimatePresence>
          {isAdding ? (
            <motion.form
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              onSubmit={handleAdd}
              className="glass-panel p-6 rounded-2xl border border-primary/30"
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-primary">New Task</h3>
                <button type="button" onClick={() => setIsAdding(false)} className="text-muted-foreground hover:text-white"><X className="w-5 h-5" /></button>
              </div>

              {/* Title + Voice */}
              <div className="flex gap-2 mb-4">
                <button
                  type="button"
                  onClick={handleVoiceMic}
                  className={`p-3 rounded-xl shrink-0 transition-all ${isListening ? 'bg-destructive/20 text-destructive border border-destructive/50 animate-pulse shadow-[0_0_20px_rgba(255,0,0,0.3)]' : 'bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-white border border-white/10'}`}
                  title={isListening ? "Stop voice input" : "Start voice input"}
                >
                  {isListening ? <Square className="w-5 h-5 fill-current" /> : <Mic className="w-5 h-5" />}
                </button>
                <input
                  autoFocus
                  required
                  value={newTaskTitle}
                  onChange={e => setNewTaskTitle(e.target.value)}
                  placeholder={isListening ? "Listening... speak your task..." : "Task title (or use mic to speak it)"}
                  className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50 transition-all"
                />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Priority</label>
                  <select
                    value={newTaskPriority}
                    onChange={e => setNewTaskPriority(e.target.value as Priority)}
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-primary/50 text-sm appearance-none"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Subject</label>
                  <input
                    value={newTaskSubject}
                    onChange={e => setNewTaskSubject(e.target.value)}
                    placeholder="e.g. Physics"
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-primary/50 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Due Date</label>
                  <input
                    type="datetime-local"
                    value={newTaskDueDate}
                    onChange={e => setNewTaskDueDate(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-primary/50 text-sm [color-scheme:dark]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Est. Minutes</label>
                  <input
                    type="number"
                    value={newTaskMinutes}
                    onChange={e => setNewTaskMinutes(e.target.value)}
                    placeholder="e.g. 60"
                    min="1"
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-primary/50 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setIsAdding(false)} className="px-5 py-2 text-muted-foreground hover:text-white text-sm">Cancel</button>
                <button type="submit" className="px-6 py-2 bg-primary text-primary-foreground rounded-xl font-bold text-sm hover:bg-primary/90 hover:shadow-[0_0_15px_rgba(0,255,255,0.4)] transition-all">
                  Save Task
                </button>
              </div>
            </motion.form>
          ) : (
            <button
              onClick={() => setIsAdding(true)}
              className="w-full py-6 rounded-2xl border-2 border-dashed border-white/10 text-muted-foreground hover:border-primary/50 hover:text-primary hover:bg-primary/5 transition-all flex flex-col items-center justify-center gap-2 group"
            >
              <div className="p-3 rounded-full bg-white/5 group-hover:bg-primary/20 transition-colors">
                <Plus className="w-6 h-6" />
              </div>
              <span className="font-medium">Add New Task</span>
              <span className="text-xs">Click or use voice command on Dashboard</span>
            </button>
          )}
        </AnimatePresence>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence>
          {filteredTasks.map(task => (
            <motion.div
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              key={task.id}
              className={`glass-panel p-6 rounded-2xl group transition-all duration-300 ${task.status === 'completed' ? 'opacity-50' : 'hover:border-primary/30 hover:-translate-y-1'}`}
            >
              <div className="flex justify-between items-start mb-4">
                <button
                  onClick={() => toggleTaskStatus(task)}
                  title={task.status === 'completed' ? 'Mark as pending' : 'Mark as completed'}
                >
                  <CheckCircle2 className={`w-6 h-6 transition-colors ${task.status === 'completed' ? 'text-primary drop-shadow-[0_0_8px_rgba(0,255,255,0.8)]' : 'text-muted-foreground hover:text-primary'}`} />
                </button>
                <div className="flex gap-2 items-center">
                  <span className={`text-xs px-2 py-1 rounded font-bold uppercase tracking-wider border ${priorityColors[task.priority as Priority] || priorityColors.medium}`}>
                    {task.priority}
                  </span>
                  <button
                    onClick={() => deleteTask({ id: task.id })}
                    className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
                    title="Delete task"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <h3 className={`text-lg font-medium mb-4 ${task.status === 'completed' ? 'line-through text-muted-foreground' : 'text-white'}`}>
                {task.title}
              </h3>

              {task.description && (
                <p className="text-sm text-muted-foreground mb-3">{task.description}</p>
              )}

              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                {task.dueDate && (
                  <div className="flex items-center gap-1.5 bg-black/40 px-2.5 py-1 rounded-lg border border-white/5">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(task.dueDate).toLocaleDateString()}
                  </div>
                )}
                {task.subject && (
                  <div className="flex items-center gap-1.5 bg-black/40 px-2.5 py-1 rounded-lg border border-white/5">
                    <BookOpen className="w-3.5 h-3.5" />
                    {task.subject}
                  </div>
                )}
                {task.estimatedMinutes && (
                  <div className="flex items-center gap-1.5 bg-black/40 px-2.5 py-1 rounded-lg border border-white/5">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {task.estimatedMinutes}m
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {filteredTasks.length === 0 && !isLoading && (
        <div className="text-center py-20 text-muted-foreground">
          <CheckCircle2 className="w-16 h-16 mx-auto mb-4 opacity-20" />
          <h3 className="text-xl font-medium text-white mb-2">All caught up!</h3>
          <p>No tasks in this view. Add one above!</p>
        </div>
      )}
    </Layout>
  );
}
