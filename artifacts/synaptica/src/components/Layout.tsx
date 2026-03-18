import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  MessageSquare, 
  CheckSquare, 
  Bell, 
  Timer, 
  BookOpen, 
  Users, 
  Activity, 
  Heart,
  Volume2
} from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/" },
  { icon: MessageSquare, label: "Socratic Chat", path: "/chat" },
  { icon: CheckSquare, label: "Tasks", path: "/tasks" },
  { icon: Bell, label: "Reminders", path: "/reminders" },
  { icon: Timer, label: "Pomodoro", path: "/pomodoro" },
  { icon: BookOpen, label: "Subjects", path: "/subjects" },
  { icon: Users, label: "Team Study", path: "/team" },
  { icon: Activity, label: "Productivity", path: "/productivity" },
  { icon: Heart, label: "Wellness", path: "/wellness" },
  { icon: Volume2, label: "Briefings", path: "/briefings" },
];

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground">
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 glass-panel border-r border-white/10 z-10 flex flex-col relative">
        <div className="p-6 flex items-center gap-3 border-b border-white/5">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center border border-primary/50 shadow-[0_0_15px_rgba(0,255,255,0.4)]">
            <div className="w-3 h-3 rounded-full bg-primary animate-pulse" />
          </div>
          <h1 className="text-2xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">
            SYNAPTICA
          </h1>
        </div>

        <nav className="flex-1 overflow-y-auto py-6 px-3 space-y-1 no-scrollbar">
          {navItems.map((item) => {
            const isActive = location === item.path;
            const Icon = item.icon;
            return (
              <Link 
                key={item.path} 
                href={item.path}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 font-medium",
                  isActive 
                    ? "bg-primary/10 text-primary border border-primary/30 shadow-[inset_0_0_20px_rgba(0,255,255,0.1)]" 
                    : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                )}
              >
                <Icon className={cn("w-5 h-5", isActive && "text-primary drop-shadow-[0_0_8px_rgba(0,255,255,0.8)]")} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/5">
          <div className="p-4 rounded-xl bg-gradient-to-br from-card to-background border border-white/5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center overflow-hidden">
              <img src={`${import.meta.env.BASE_URL}images/ai-core.png`} alt="AI Core" className="w-full h-full object-cover opacity-80" />
            </div>
            <div>
              <p className="text-sm font-medium">System Online</p>
              <p className="text-xs text-primary flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" /> Listening
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 relative overflow-y-auto no-scrollbar">
        {/* Decorative background image */}
        <div className="absolute inset-0 z-0 opacity-[0.03] pointer-events-none">
          <img src={`${import.meta.env.BASE_URL}images/hero-bg.png`} alt="" className="w-full h-full object-cover" />
        </div>
        
        <div className="relative z-10 p-8 max-w-7xl mx-auto min-h-full">
          {children}
        </div>
      </main>
    </div>
  );
}
