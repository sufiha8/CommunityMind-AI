import { Link } from "wouter";
import { motion } from "framer-motion";
import { Building2, Users, ShieldAlert, ArrowRight, Activity, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Home() {
  return (
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">
      {/* Abstract Background Elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] right-[-5%] w-[40%] h-[40%] rounded-full bg-chart-1/5 blur-[120px]" />
        <div className="absolute bottom-[-10%] left-[-5%] w-[50%] h-[50%] rounded-full bg-chart-3/5 blur-[150px]" />
      </div>

      <header className="px-6 lg:px-12 py-6 flex items-center justify-between z-10">
        <div className="flex items-center gap-3 text-primary">
          <div className="bg-chart-1/20 p-2 rounded-lg">
            <ShieldAlert className="w-6 h-6 text-chart-1" />
          </div>
          <span className="font-bold tracking-tight text-xl text-foreground">CommunityMind AI</span>
        </div>
        <div className="hidden md:flex gap-6 text-sm font-medium text-muted-foreground">
          <span>Platform</span>
          <span>Solutions</span>
          <span>Security</span>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-6 text-center z-10 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="max-w-4xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary text-secondary-foreground text-xs font-mono mb-8 uppercase tracking-widest border border-border">
            <span className="w-2 h-2 rounded-full bg-chart-1 animate-pulse" />
            System Online • Operational
          </div>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tighter text-foreground leading-[1.1] mb-6">
            Decision Intelligence for <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-chart-1 to-chart-3">
              Smart Communities
            </span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-12 font-medium">
            The nerve center for city operators. Process complaints, predict urban events, and make authoritative decisions with real-time AI assistance.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            <RoleCard 
              title="Government Officer"
              description="Access the mission control dashboard, predictive analytics, and real-time alerts."
              icon={Building2}
              href="/dashboard"
              primary
              delay={0.1}
            />
            <RoleCard 
              title="Citizen Portal"
              description="Submit complaints, view status, and track community health metrics."
              icon={Users}
              href="/complaints"
              delay={0.2}
            />
            <RoleCard 
              title="System Admin"
              description="Manage integrations, user roles, and platform health."
              icon={Activity}
              href="/dashboard"
              delay={0.3}
            />
          </div>
        </motion.div>
      </main>

      <footer className="py-8 text-center text-sm text-muted-foreground z-10 border-t border-border/50">
        <p>Built for resilience and trust. Powered by Gemini.</p>
      </footer>
    </div>
  );
}

function RoleCard({ title, description, icon: Icon, href, primary, delay }: {
  title: string;
  description: string;
  icon: any;
  href: string;
  primary?: boolean;
  delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
    >
      <Link href={href}>
        <div className={`group relative p-8 rounded-2xl border text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-xl cursor-pointer h-full flex flex-col ${
          primary 
            ? "bg-card border-chart-1/30 shadow-lg shadow-chart-1/5" 
            : "bg-card border-border hover:border-chart-3/30 hover:shadow-chart-3/5"
        }`}>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-6 transition-colors ${
            primary ? "bg-chart-1/10 text-chart-1" : "bg-secondary text-foreground group-hover:bg-chart-3/10 group-hover:text-chart-3"
          }`}>
            <Icon className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-foreground mb-3">{title}</h3>
          <p className="text-muted-foreground text-sm mb-8 flex-1">{description}</p>
          <div className={`flex items-center gap-2 text-sm font-bold uppercase tracking-wider ${
            primary ? "text-chart-1" : "text-muted-foreground group-hover:text-chart-3"
          }`}>
            Enter Portal <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
