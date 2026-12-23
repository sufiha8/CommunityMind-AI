import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  CheckCircle2, Clock, AlertTriangle, Activity,
  Shield, Globe, RefreshCw, ChevronRight
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

interface StatusData {
  systemStatus: string;
  lastUpdated: string;
  summary: {
    total: number;
    resolved: number;
    inProgress: number;
    open: number;
    resolutionRate: number;
  };
  byCategory: Array<{
    category: string;
    total: number;
    resolved: number;
    resolutionRate: number;
  }>;
  recentlyResolved: Array<{
    ticketId: string;
    title: string;
    category: string;
    resolvedAt: string;
  }>;
  activeAlerts: Array<{
    title: string;
    message: string;
    severity: string;
    category: string;
    createdAt: string;
  }>;
}

const SEVERITY_COLORS: Record<string, string> = {
  critical: "border-l-destructive bg-destructive/5",
  high: "border-l-chart-2 bg-chart-2/5",
  warning: "border-l-chart-2 bg-chart-2/5",
  info: "border-l-chart-3 bg-chart-3/5",
};

const SEVERITY_BADGE: Record<string, string> = {
  critical: "bg-destructive/10 text-destructive border-destructive/30",
  high: "bg-chart-2/10 text-chart-2 border-chart-2/30",
  warning: "bg-chart-2/10 text-chart-2 border-chart-2/30",
  info: "bg-chart-3/10 text-chart-3 border-chart-3/30",
};

const CATEGORY_COLORS = [
  "bg-chart-1/10 text-chart-1 border-chart-1/20",
  "bg-chart-2/10 text-chart-2 border-chart-2/20",
  "bg-chart-3/10 text-chart-3 border-chart-3/20",
  "bg-chart-4/10 text-chart-4 border-chart-4/20",
  "bg-chart-5/10 text-chart-5 border-chart-5/20",
];

export function StatusBoard() {
  const { data, isLoading, refetch, isFetching } = useQuery<StatusData>({
    queryKey: ["public-status"],
    queryFn: async () => {
      const res = await fetch("/api/status");
      if (!res.ok) throw new Error("Failed to fetch status");
      return res.json();
    },
    refetchInterval: 60_000,
  });

  const isOperational = data?.systemStatus === "operational";

  return (
    <div className="space-y-8 pb-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Community Status Board</h1>
          <p className="text-muted-foreground font-medium mt-1">
            Live public transparency view — track issue resolution across the city.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => refetch()}
            className="p-2 rounded-lg hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground"
            disabled={isFetching}
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
          </button>
          {data && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary border border-border text-xs font-mono">
              <span className={`relative flex h-2 w-2`}>
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isOperational ? "bg-chart-1" : "bg-destructive"}`}></span>
                <span className={`relative inline-flex rounded-full h-2 w-2 ${isOperational ? "bg-chart-1" : "bg-destructive"}`}></span>
              </span>
              {isOperational ? "ALL SYSTEMS OPERATIONAL" : "SYSTEM ALERT"}
            </div>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
      ) : data ? (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              {
                label: "Total Issues Reported",
                value: data.summary.total,
                icon: Globe,
                color: "text-foreground",
              },
              {
                label: "Resolved",
                value: data.summary.resolved,
                icon: CheckCircle2,
                color: "text-chart-1",
              },
              {
                label: "In Progress",
                value: data.summary.inProgress,
                icon: Clock,
                color: "text-chart-3",
              },
              {
                label: "Resolution Rate",
                value: `${data.summary.resolutionRate}%`,
                icon: Activity,
                color: "text-chart-1",
              },
            ].map(({ label, value, icon: Icon, color }, i) => (
              <motion.div key={label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                <Card className="bg-card border-border shadow-sm">
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
                      <Icon className={`w-4 h-4 ${color}`} />
                    </div>
                    <p className={`text-3xl font-mono font-bold ${color}`}>{value}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {data.activeAlerts.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-chart-2" /> Active Community Alerts
              </h2>
              {data.activeAlerts.map((alert, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.07 }}
                  className={`border-l-4 p-4 rounded-r-xl ${SEVERITY_COLORS[alert.severity] || SEVERITY_COLORS.info}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-sm text-foreground">{alert.title}</span>
                        <Badge className={`text-[10px] border ${SEVERITY_BADGE[alert.severity] || ""}`}>
                          {alert.severity.toUpperCase()}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{alert.message}</p>
                    </div>
                    <p className="text-[10px] text-muted-foreground font-mono shrink-0">
                      {new Date(alert.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="bg-card border-border shadow-sm">
              <CardHeader className="border-b border-border/50 pb-4">
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  <Shield className="w-4 h-4 text-chart-3" /> Issue Resolution by Category
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border/50">
                  {data.byCategory.map((cat, i) => (
                    <div key={cat.category} className="px-5 py-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className={`text-[10px] border ${CATEGORY_COLORS[i % CATEGORY_COLORS.length]}`}>
                            {cat.category}
                          </Badge>
                          <span className="text-xs text-muted-foreground">{cat.total} issues</span>
                        </div>
                        <span className="text-xs font-mono font-bold text-foreground">{cat.resolutionRate}% resolved</span>
                      </div>
                      <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                        <motion.div
                          className="h-full bg-chart-1 rounded-full"
                          initial={{ width: 0 }}
                          animate={{ width: `${cat.resolutionRate}%` }}
                          transition={{ delay: 0.3 + i * 0.05, duration: 0.6 }}
                        />
                      </div>
                    </div>
                  ))}
                  {data.byCategory.length === 0 && (
                    <p className="p-6 text-sm text-muted-foreground text-center">No category data available</p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card border-border shadow-sm">
              <CardHeader className="border-b border-border/50 pb-4">
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-chart-1" /> Recently Resolved Issues
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border/50">
                  {data.recentlyResolved.map((item, i) => (
                    <motion.div
                      key={item.ticketId}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.2 + i * 0.05 }}
                      className="px-5 py-4 flex items-start gap-3 hover:bg-muted/30 transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4 text-chart-1 mt-0.5 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-[10px] font-mono font-bold text-muted-foreground">{item.ticketId}</span>
                          <Badge variant="outline" className="text-[10px]">{item.category}</Badge>
                        </div>
                        <p className="text-sm font-medium text-foreground truncate">{item.title}</p>
                        <p className="text-[10px] text-muted-foreground font-mono mt-0.5">
                          Resolved {new Date(item.resolvedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-muted-foreground/40 shrink-0 mt-1" />
                    </motion.div>
                  ))}
                  {data.recentlyResolved.length === 0 && (
                    <p className="p-6 text-sm text-muted-foreground text-center">No resolved issues yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <p className="text-center text-xs text-muted-foreground font-mono">
            Last updated: {new Date(data.lastUpdated).toLocaleString()} • Refreshes every 60 seconds
          </p>
        </>
      ) : (
        <div className="text-center py-12 text-muted-foreground">Failed to load status data</div>
      )}
    </div>
  );
}
