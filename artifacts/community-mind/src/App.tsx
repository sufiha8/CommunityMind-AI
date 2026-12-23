import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Layout } from "@/components/layout";
import { Home } from "@/pages/home";
import { Dashboard } from "@/pages/dashboard";
import { Chat } from "@/pages/chat";
import { Complaints } from "@/pages/complaints";
import { Analytics } from "@/pages/analytics";
import { Alerts } from "@/pages/alerts";
import { Resources } from "@/pages/resources";
import { Reports } from "@/pages/reports";
import { StatusBoard } from "@/pages/status";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Switch>
            <Route path="/" component={Home} />
            <Route>
              <Layout>
                <Switch>
                  <Route path="/dashboard" component={Dashboard} />
                  <Route path="/chat" component={Chat} />
                  <Route path="/complaints" component={Complaints} />
                  <Route path="/analytics" component={Analytics} />
                  <Route path="/alerts" component={Alerts} />
                  <Route path="/resources" component={Resources} />
                  <Route path="/reports" component={Reports} />
                  <Route path="/status" component={StatusBoard} />
                  <Route component={NotFound} />
                </Switch>
              </Layout>
            </Route>
          </Switch>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
