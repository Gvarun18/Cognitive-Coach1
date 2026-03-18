import { useState } from "react";
import { useGetTasks, useCreateTask, useUpdateTask, useDeleteTask, getGetTasksQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Mic, CheckCircle2, Clock, AlertCircle, Trash2 } from "lucide-react";
import { useVoice } from "@/hooks/use-voice";

export default function Tasks() {
  const [filter, setFilter] = useState<'all'|'pending'|'completed'>('all');
  const [isAdding, setIsAdding] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  
  const queryClient = useQueryClient();
  const { data: tasks = [], isLoading } = useGetTasks();
  
  const invalidateTasks = () => queryClient.invalidateQueries({ queryKey: getGetTasksQueryKey() });
  
  const { mutate: createTask } = useCreateTask({ mutation: { onSuccess: invalidateTasks }});
  const { mutate: updateTask } = useUpdateTask({ mutation: { onSuccess: invalidateTasks }});
  const { mutate: deleteTask } = useDeleteTask({ mutation: { onSuccess: invalidateTasks }});
  
  const { isListening, transcript, startListening, stopListening } = useVoice();

  // Handle voice input for task creation
  if (transcript && isListening && !newTaskTitle.includes(transcript)) {
    setNewTaskTitle(transcript);
  }

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    createTask({
      data: {
        title: newTaskTitle,
        priority: "medium"
      }
    });
    setNewTaskTitle("");
    setIsAdding(false);
    if (isListening) stopListening();
  };

  const filteredTasks = tasks.filter(t => {
    if (filter === 'pending') return t.status === 'pending' || t.status === 'in_progress';
    if (filter === 'completed') return t.status === 'completed';
    return true;
  });

  return (
    <Layout>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-4xl font-display font-bold">Voice Task Manager</h1>
          <p className="text-muted-foreground">Manage your study workflow effortlessly.</p>
        </div>
        
        <div className="flex gap-2 p-1 glass-panel rounded-full">
          {(['all', 'pending', 'completed'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${
                filter === f ? 'bg-primary text-primary-foreground shadow-[0_0_15px_rgba(0,255,255,0.4)]' : 'hover:bg-white/5'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-8">
        {isAdding ? (
          <motion.form 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            onSubmit={handleAdd}
            className="glass-panel p-2 rounded-full flex items-center gap-2 border-primary/50 border-glow"
          >
            <button 
              type="button"
              onClick={isListening ? stopListening : startListening}
              className={`p-3 rounded-full transition-colors ${isListening ? 'bg-destructive/20 text-destructive animate-pulse' : 'hover:bg-white/10 text-muted-foreground'}`}
            >
              <Mic className="w-5 h-5" />
            </button>
            <input 
              autoFocus
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="e.g. Finish physics assignment for tomorrow..."
              className="flex-1 bg-transparent border-none focus:outline-none text-white px-2 placeholder:text-muted-foreground"
            />
            <button type="button" onClick={() => setIsAdding(false)} className="px-4 py-2 text-muted-foreground hover:text-white">Cancel</button>
            <button type="submit" className="px-6 py-2 bg-primary text-primary-foreground rounded-full font-bold">Save</button>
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
          </button>
        )}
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
              className={`glass-panel p-6 rounded-2xl group transition-all duration-300 ${
                task.status === 'completed' ? 'opacity-60 grayscale' : 'hover:border-primary/30 hover:-translate-y-1'
              }`}
            >
              <div className="flex justify-between items-start mb-4">
                <div 
                  onClick={() => updateTask({ id: task.id, data: { status: task.status === 'completed' ? 'pending' : 'completed' }})}
                  className="cursor-pointer"
                >
                  <CheckCircle2 className={`w-6 h-6 transition-colors ${task.status === 'completed' ? 'text-primary drop-shadow-[0_0_8px_rgba(0,255,255,0.8)]' : 'text-muted-foreground hover:text-primary'}`} />
                </div>
                <div className="flex gap-2">
                  <span className={`text-xs px-2 py-1 rounded font-bold uppercase tracking-wider ${
                    task.priority === 'urgent' ? 'bg-destructive/20 text-destructive border border-destructive/30' :
                    task.priority === 'high' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' :
                    'bg-white/10 text-gray-300 border border-white/20'
                  }`}>
                    {task.priority}
                  </span>
                  <button onClick={() => deleteTask({ id: task.id })} className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              <h3 className={`text-lg font-medium mb-4 ${task.status === 'completed' ? 'line-through text-muted-foreground' : 'text-white'}`}>
                {task.title}
              </h3>
              
              <div className="flex items-center gap-4 text-sm text-muted-foreground mt-auto">
                {task.dueDate && (
                  <div className="flex items-center gap-1.5 bg-black/40 px-3 py-1.5 rounded-lg border border-white/5">
                    <Clock className="w-4 h-4" />
                    {new Date(task.dueDate).toLocaleDateString()}
                  </div>
                )}
                {task.subject && (
                  <div className="flex items-center gap-1.5 bg-black/40 px-3 py-1.5 rounded-lg border border-white/5">
                    <BookOpen className="w-4 h-4" />
                    {task.subject}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      
      {filteredTasks.length === 0 && !isLoading && (
        <div className="text-center py-20 text-muted-foreground">
          <CheckSquare className="w-16 h-16 mx-auto mb-4 opacity-20" />
          <h3 className="text-xl font-medium text-white mb-2">All caught up!</h3>
          <p>You have no tasks in this view.</p>
        </div>
      )}
    </Layout>
  );
}

// Just a helper import for icon
import { BookOpen } from "lucide-react";
