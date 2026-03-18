import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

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

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false
    }
  }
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

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
