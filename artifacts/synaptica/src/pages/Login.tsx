import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BrainCircuit, Mic, Sparkles, ChevronRight, BookOpen, Timer, Heart, Zap } from "lucide-react";

interface LoginProps {
  onLogin: (name: string) => void;
}

const features = [
  { icon: Mic, label: "Real-Time Voice AI", desc: "Interrupt, redirect, converse naturally" },
  { icon: BookOpen, label: "Socratic Intelligence", desc: "Guides thinking, never just gives answers" },
  { icon: Timer, label: "Focus Coaching", desc: "Pomodoro sessions with voice check-ins" },
  { icon: Heart, label: "Burnout Guard", desc: "Detects stress before you burn out" },
];

const particles = Array.from({ length: 60 }, (_, i) => ({
  id: i,
  x: Math.random() * 100,
  y: Math.random() * 100,
  size: Math.random() * 3 + 1,
  duration: Math.random() * 8 + 4,
  delay: Math.random() * 5,
}));

export default function Login({ onLogin }: LoginProps) {
  const [name, setName] = useState("");
  const [phase, setPhase] = useState<"splash" | "enter" | "ready">("splash");
  const [isAnimatingOut, setIsAnimatingOut] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setPhase("enter"), 2200);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (phase === "enter") setTimeout(() => inputRef.current?.focus(), 500);
  }, [phase]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setIsAnimatingOut(true);
    setTimeout(() => onLogin(name.trim()), 900);
  };

  return (
    <div className="fixed inset-0 bg-[#030712] overflow-hidden flex items-center justify-center">
      {/* Animated background particles */}
      {particles.map(p => (
        <motion.div
          key={p.id}
          className="absolute rounded-full"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
            background: p.id % 3 === 0
              ? 'rgba(0,255,255,0.6)'
              : p.id % 3 === 1
              ? 'rgba(167,139,250,0.6)'
              : 'rgba(255,255,255,0.3)',
          }}
          animate={{
            y: [0, -40, 0],
            opacity: [0, 0.8, 0],
            scale: [0, 1, 0],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}

      {/* Glowing orbs background */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-secondary/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-primary/5 rounded-full blur-[80px] pointer-events-none -translate-x-1/2 -translate-y-1/2" />

      {/* Grid lines */}
      <div className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: 'linear-gradient(rgba(0,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,255,0.5) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }}
      />

      <AnimatePresence mode="wait">
        {/* Splash phase */}
        {phase === "splash" && (
          <motion.div
            key="splash"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.2 }}
            transition={{ duration: 0.6 }}
            className="flex flex-col items-center gap-6"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              className="w-32 h-32 rounded-full border-2 border-primary/30 border-dashed flex items-center justify-center"
            >
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                className="w-24 h-24 rounded-full border border-secondary/40 border-dotted flex items-center justify-center"
              >
                <motion.div
                  animate={{ scale: [1, 1.15, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-[0_0_40px_rgba(0,255,255,0.5)]"
                >
                  <BrainCircuit className="w-8 h-8 text-white" />
                </motion.div>
              </motion.div>
            </motion.div>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="text-4xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary"
            >
              SYNAPTICA
            </motion.p>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              transition={{ delay: 1 }}
              className="text-muted-foreground text-sm tracking-[0.3em] uppercase"
            >
              Initializing Neural Interface...
            </motion.p>
          </motion.div>
        )}

        {/* Enter name phase */}
        {phase === "enter" && !isAnimatingOut && (
          <motion.div
            key="enter"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, filter: "blur(20px)" }}
            transition={{ duration: 0.7, type: "spring" }}
            className="w-full max-w-5xl px-6 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center"
          >
            {/* Left: Branding */}
            <div>
              <motion.div
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="flex items-center gap-3 mb-8"
              >
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-[0_0_30px_rgba(0,255,255,0.4)]">
                  <BrainCircuit className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">
                    SYNAPTICA
                  </h1>
                  <p className="text-xs text-muted-foreground tracking-[0.2em] uppercase">AI Voice Study Companion</p>
                </div>
              </motion.div>

              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-4xl lg:text-5xl font-display font-bold leading-tight mb-4"
              >
                The only AI that understands{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-secondary to-primary">
                  how you feel
                </span>{" "}
                when you speak.
              </motion.h2>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="text-muted-foreground text-lg mb-8 leading-relaxed"
              >
                A real-time voice study partner that listens, guides, adapts, and cares — all through conversation.
              </motion.p>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
                className="grid grid-cols-2 gap-3"
              >
                {features.map((f, i) => (
                  <motion.div
                    key={f.label}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.7 + i * 0.1 }}
                    className="flex items-start gap-3 p-3 rounded-xl bg-white/3 border border-white/5"
                  >
                    <f.icon className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs font-bold text-white">{f.label}</div>
                      <div className="text-xs text-muted-foreground">{f.desc}</div>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </div>

            {/* Right: Login form */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
            >
              <div className="relative p-8 rounded-3xl border border-white/10 bg-white/3 backdrop-blur-xl overflow-hidden">
                <div className="absolute -top-20 -right-20 w-40 h-40 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-secondary/10 rounded-full blur-3xl pointer-events-none" />

                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="w-5 h-5 text-primary" />
                    <span className="text-sm font-medium text-primary uppercase tracking-wider">Welcome</span>
                  </div>
                  <h3 className="text-2xl font-display font-bold text-white mb-1">Start your journey</h3>
                  <p className="text-muted-foreground text-sm mb-8">Enter your name to personalize your AI experience</p>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">Your name</label>
                      <input
                        ref={inputRef}
                        value={name}
                        onChange={e => setName(e.target.value)}
                        placeholder="e.g. Alex, Jordan, Priya..."
                        className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-4 text-white text-lg focus:outline-none focus:border-primary/70 focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-muted-foreground/50"
                      />
                    </div>

                    <motion.button
                      type="submit"
                      disabled={!name.trim()}
                      whileHover={{ scale: name.trim() ? 1.02 : 1 }}
                      whileTap={{ scale: 0.98 }}
                      className="w-full py-4 rounded-2xl bg-gradient-to-r from-primary to-secondary text-white font-bold text-lg tracking-wide flex items-center justify-center gap-3 disabled:opacity-30 disabled:cursor-not-allowed shadow-[0_0_30px_rgba(0,255,255,0.3)] hover:shadow-[0_0_50px_rgba(0,255,255,0.5)] transition-all"
                    >
                      <Zap className="w-5 h-5" />
                      Launch Synaptica
                      <ChevronRight className="w-5 h-5" />
                    </motion.button>
                  </form>

                  <div className="mt-6 flex items-center gap-3">
                    <div className="h-px flex-1 bg-white/5" />
                    <span className="text-xs text-muted-foreground">powered by voice intelligence</span>
                    <div className="h-px flex-1 bg-white/5" />
                  </div>

                  <div className="mt-4 flex justify-center gap-4">
                    {["No account needed", "100% private", "Works offline"].map(t => (
                      <div key={t} className="flex items-center gap-1 text-xs text-muted-foreground">
                        <span className="w-1 h-1 rounded-full bg-primary" />
                        {t}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
