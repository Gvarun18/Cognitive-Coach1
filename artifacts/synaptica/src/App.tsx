import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@workspace/replit-auth-web";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BrainCircuit } from "lucide-react";

import Dashboard from "./pages/Dashboard";
import Chat from "./pages/Chat";
import Tasks from "./pages/Tasks";
import Reminders from "./pages/Reminders";
import Pomodoro from "./pages/Pomodoro";
import Subjects from "./pages/Subjects";
import Team from "./pages/Team";
import Productivity from "./pages/Productivity";
import Wellness from "./pages/Wellness";
import Briefings from "./pages/Briefings";
import NotFound from "./pages/not-found";
import CursorTrail from "./components/CursorTrail";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { refetchOnWindowFocus: false, retry: false },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/chat" component={Chat} />
      <Route path="/tasks" component={Tasks} />
      <Route path="/reminders" component={Reminders} />
      <Route path="/pomodoro" component={Pomodoro} />
      <Route path="/subjects" component={Subjects} />
      <Route path="/team" component={Team} />
      <Route path="/productivity" component={Productivity} />
      <Route path="/wellness" component={Wellness} />
      <Route path="/briefings" component={Briefings} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AuthGate({ children }: { children: React.ReactNode }) {
  const { isLoading, isAuthenticated, login } = useAuth();

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-[#030712] flex items-center justify-center">
        <motion.div
          animate={{ scale: [1, 1.15, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="w-20 h-20 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-[0_0_40px_rgba(0,255,255,0.4)]"
        >
          <BrainCircuit className="w-10 h-10 text-white" />
        </motion.div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage onLogin={login} />;
  }

  return <>{children}</>;
}

const particles = Array.from({ length: 50 }, (_, i) => ({
  id: i,
  x: Math.random() * 100,
  y: Math.random() * 100,
  size: Math.random() * 3 + 1,
  duration: Math.random() * 8 + 4,
  delay: Math.random() * 5,
  color: i % 3 === 0 ? 'rgba(0,255,255,' : i % 3 === 1 ? 'rgba(167,139,250,' : 'rgba(255,255,255,',
}));

function LoginPage({ onLogin }: { onLogin: () => void }) {
  const [hovered, setHovered] = useState(false);

  return (
    <div className="fixed inset-0 bg-[#030712] overflow-hidden flex items-center justify-center">
      {/* Particles */}
      {particles.map(p => (
        <motion.div
          key={p.id}
          className="absolute rounded-full"
          style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.size, height: p.size }}
          animate={{ y: [0, -40, 0], opacity: [0, 0.7, 0], scale: [0, 1, 0] }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}

      {/* Glowing background orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-500/8 rounded-full blur-[100px]" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-purple-500/8 rounded-full blur-[100px]" />

      {/* Grid */}
      <div className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: 'linear-gradient(rgba(0,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,255,0.5) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, type: "spring" }}
        className="relative z-10 w-full max-w-md px-6"
      >
        {/* Card */}
        <div className="rounded-3xl border border-white/10 bg-white/3 backdrop-blur-2xl p-10 shadow-[0_0_80px_rgba(0,255,255,0.06)]">
          {/* Logo */}
          <div className="flex justify-center mb-8">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              className="w-20 h-20 rounded-full border-2 border-primary/30 border-dashed flex items-center justify-center"
            >
              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-[0_0_30px_rgba(0,255,255,0.5)]">
                <BrainCircuit className="w-8 h-8 text-white" />
              </div>
            </motion.div>
          </div>

          <h1
            className="text-4xl font-bold text-center text-transparent bg-clip-text bg-gradient-to-r from-primary via-secondary to-primary mb-2"
            style={{ fontFamily: "'Orbitron', sans-serif", letterSpacing: "0.15em" }}
          >
            SYNAPTICA
          </h1>
          <p className="text-center text-muted-foreground text-sm mb-2">AI Voice Study Companion</p>
          <p className="text-center text-muted-foreground/60 text-xs mb-10 tracking-wider uppercase">
            The only AI that listens, guides & adapts
          </p>

          {/* Features */}
          <div className="grid grid-cols-2 gap-2 mb-8">
            {[
              { label: "Real-time Voice AI", desc: "Interrupt & redirect anytime" },
              { label: "Socratic Intelligence", desc: "Guides thinking, not answers" },
              { label: "Emotion Aware", desc: "Responds to how you feel" },
              { label: "Focus Coaching", desc: "Pomodoro + wellness guard" },
            ].map(f => (
              <div key={f.label} className="p-3 rounded-xl bg-white/3 border border-white/5">
                <div className="text-[10px] font-bold text-primary mb-0.5">{f.label}</div>
                <div className="text-[10px] text-muted-foreground">{f.desc}</div>
              </div>
            ))}
          </div>

          <motion.button
            onClick={onLogin}
            onHoverStart={() => setHovered(true)}
            onHoverEnd={() => setHovered(false)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            className="w-full py-4 rounded-2xl font-bold text-white text-sm tracking-wider flex items-center justify-center gap-2 transition-all"
            style={{
              background: hovered
                ? 'linear-gradient(135deg, rgba(0,255,255,0.9), rgba(167,139,250,0.9))'
                : 'linear-gradient(135deg, rgba(0,200,220,0.8), rgba(140,100,240,0.8))',
              boxShadow: hovered
                ? '0 0 50px rgba(0,255,255,0.4), 0 8px 30px rgba(0,0,0,0.4)'
                : '0 0 25px rgba(0,255,255,0.2), 0 8px 20px rgba(0,0,0,0.3)',
            }}
          >
            <BrainCircuit className="w-5 h-5" />
            Continue with Replit
          </motion.button>

          <p className="text-center text-xs text-muted-foreground/50 mt-4">
            Secure login · No data stored without consent
          </p>
        </div>
      </motion.div>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <CursorTrail />
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthGate>
            <Router />
          </AuthGate>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
