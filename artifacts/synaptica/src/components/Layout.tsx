import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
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
  Volume2,
  LogOut,
  User,
} from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useAuth } from "@workspace/replit-auth-web";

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
  { icon: Users, label: "Team", path: "/team" },
  { icon: Activity, label: "Productivity", path: "/productivity" },
  { icon: Heart, label: "Wellness", path: "/wellness" },
  { icon: Volume2, label: "Briefings", path: "/briefings" },
];

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  const displayName = user?.firstName || user?.email?.split("@")[0] || "Student";
  const avatar = user?.profileImageUrl;

  return (
    <div className="flex flex-col h-screen w-full overflow-hidden bg-background text-foreground">
      {/* Top Header Bar */}
      <header className="flex-shrink-0 z-20 border-b border-white/8 bg-black/60 backdrop-blur-xl">
        <div className="flex items-center px-4 h-14">
          {/* Logo */}
          <div className="flex items-center gap-2 mr-6 min-w-fit">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-[0_0_15px_rgba(0,255,255,0.4)]">
              <div className="w-3 h-3 rounded-full bg-white animate-pulse" />
            </div>
            <span
              className="text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary via-secondary to-primary"
              style={{ fontFamily: "'Orbitron', sans-serif", letterSpacing: "0.12em" }}
            >
              SYNAPTICA
            </span>
          </div>

          {/* Nav tabs */}
          <nav className="flex items-center gap-0.5 flex-1 overflow-x-auto no-scrollbar">
            {navItems.map((item) => {
              const isActive = location === item.path;
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-200 relative",
                    isActive
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                  )}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeTab"
                      className="absolute inset-0 bg-primary/10 border border-primary/25 rounded-lg"
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    />
                  )}
                  <Icon className={cn("w-3.5 h-3.5 relative z-10", isActive && "text-primary")} />
                  <span className="relative z-10">{item.label}</span>
                  {isActive && (
                    <motion.div
                      layoutId="activeUnderline"
                      className="absolute bottom-0 left-3 right-3 h-0.5 bg-primary rounded-full"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* User area */}
          <div className="flex items-center gap-3 ml-4 min-w-fit">
            <div className="flex items-center gap-2">
              {avatar ? (
                <img src={avatar} alt={displayName} className="w-7 h-7 rounded-full border border-white/20 object-cover" />
              ) : (
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary/40 to-secondary/40 border border-white/20 flex items-center justify-center">
                  <User className="w-3.5 h-3.5 text-white" />
                </div>
              )}
              <span className="text-xs text-muted-foreground hidden sm:block">{displayName}</span>
            </div>
            <button
              onClick={logout}
              className="w-7 h-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center hover:bg-red-500/10 hover:border-red-500/30 hover:text-red-400 transition-all"
              title="Log out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 relative overflow-y-auto no-scrollbar">
        <div className="absolute inset-0 z-0 opacity-[0.025] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(ellipse at 20% 50%, rgba(0,255,255,0.15) 0%, transparent 60%), radial-gradient(ellipse at 80% 50%, rgba(167,139,250,0.15) 0%, transparent 60%)',
          }}
        />
        <div className="relative z-10 p-6 max-w-7xl mx-auto min-h-full">
          {children}
        </div>
      </main>
    </div>
  );
}
