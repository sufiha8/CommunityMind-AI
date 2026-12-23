import { 
  useGetDashboardSummary, 
  useGetRecentActivity, 
  useGetDashboardTrends,
  useListAlerts 
} from "@workspace/api-client-react";
import { motion } from "framer-motion";
import { 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Cpu
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Link } from "wouter";

export function Dashboard() {
  const { data: summary, isLoading: loadingSummary } = useGetDashboardSummary();
  const { data: activity, isLoading: loadingActivity } = useGetRecentActivity();
  const { data: trends, isLoading: loadingTrends } = useGetDashboardTrends();
  const { data: alerts, isLoading: loadingAlerts } = useListAlerts();

  const activeAlerts = alerts?.filter(a => !a.dismissed) || [];
  const criticalCount = activeAlerts.filter(a => a.severity === 'critical').length;

  return (
    <div className="space-y-8 pb-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Command Center</h1>
          <p className="text-muted-foreground font-medium mt-1">Real-time civic intelligence and operations.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 rounded-full bg-secondary border border-border flex items-center gap-2 text-xs font-mono">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-chart-1 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-chart-1"></span>
            </span>
            LIVE SYNC
          </div>
        </div>
      </div>

      {activeAlerts.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`border-l-4 p-4 rounded-r-lg shadow-sm flex items-start gap-4 ${
            criticalCount > 0 ? "bg-destructive/10 border-destructive text-destructive-foreground" : "bg-chart-2/10 border-chart-2 text-foreground"
          }`}
        >
          <AlertTriangle className={`w-5 h-5 mt-0.5 ${criticalCount > 0 ? "text-destructive" : "text-chart-2"}`} />
          <div className="flex-1">
            <h3 className="font-bold text-sm">
              {criticalCount > 0 ? `${criticalCount} Critical Alerts Active` : `${activeAlerts.length} System Alerts Active`}
            </h3>
            <p className="text-xs mt-1 opacity-90">Attention required for active municipal anomalies.</p>
          </div>
          <Link href="/alerts" className="text-xs font-bold uppercase tracking-wider hover:underline flex items-center gap-1">
            View All <ArrowUpRight className="w-3 h-3" />
          </Link>
        </motion.div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard 
          title="Total Complaints" 
          value={summary?.totalComplaints} 
          loading={loadingSummary} 
          icon={Activity}
          trend="+12%"
          trendUp={true}
        />
        <KpiCard 
          title="Pending Resolution" 
          value={summary?.pendingComplaints} 
          loading={loadingSummary} 
          icon={Clock}
          trend="-5%"
          trendUp={false}
        />
        <KpiCard 
          title="Citizen Satisfaction" 
          value={summary ? `${summary.citizenSatisfaction}%` : undefined} 
          loading={loadingSummary} 
          icon={CheckCircle2}
          trend="+2.4%"
          trendUp={true}
          valueColor="text-chart-1"
        />
        <KpiCard 
          title="AI Queries" 
          value={summary?.aiQueriesCount} 
          loading={loadingSummary} 
          icon={Cpu}
          trend="High Usage"
          trendUp={true}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="col-span-1 lg:col-span-2 shadow-sm border-border bg-card">
          <CardHeader>
            <CardTitle className="text-lg font-bold flex items-center justify-between">
              Complaint Volume Trend
              <Badge variant="outline" className="font-mono text-xs font-normal bg-secondary">LAST 30 DAYS</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loadingTrends ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trends?.complaints || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--chart-3))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--chart-3))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="date" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                      tickFormatter={(val) => new Date(val).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12, fontFamily: 'var(--font-mono)' }}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                      itemStyle={{ fontFamily: 'var(--font-mono)', color: 'hsl(var(--foreground))' }}
                      labelStyle={{ color: 'hsl(var(--muted-foreground))', marginBottom: '4px' }}
                      labelFormatter={(val) => new Date(val).toLocaleDateString()}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="value" 
                      stroke="hsl(var(--chart-3))" 
                      strokeWidth={3}
                      fillOpacity={1} 
                      fill="url(#colorValue)" 
                      animationDuration={1500}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-1 shadow-sm border-border bg-card flex flex-col">
          <CardHeader className="border-b border-border/50 pb-4">
            <CardTitle className="text-lg font-bold">Live Activity Feed</CardTitle>
          </CardHeader>
          <CardContent className="p-0 flex-1 overflow-auto">
            {loadingActivity ? (
              <div className="p-4 space-y-4">
                {[1,2,3,4,5].map(i => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : activity?.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground text-sm">No recent activity</div>
            ) : (
              <div className="divide-y divide-border/50">
                {activity?.map((item) => (
                  <div key={item.id} className="p-4 hover:bg-muted/50 transition-colors">
                    <div className="flex items-start gap-3">
                      <div className={`mt-0.5 w-2 h-2 rounded-full ${
                        item.severity === 'critical' ? 'bg-destructive' :
                        item.severity === 'high' ? 'bg-chart-2' :
                        item.severity === 'medium' ? 'bg-chart-4' : 'bg-chart-1'
                      }`} />
                      <div>
                        <p className="text-sm font-medium text-foreground">{item.title}</p>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{item.description}</p>
                        <p className="text-[10px] text-muted-foreground font-mono mt-2 uppercase tracking-wider">
                          {new Date(item.createdAt).toLocaleTimeString()} • {item.type}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function KpiCard({ title, value, loading, icon: Icon, trend, trendUp, valueColor = "text-foreground" }: any) {
  return (
    <Card className="shadow-sm border-border bg-card overflow-hidden">
      <CardContent className="p-6">
        <div className="flex justify-between items-start mb-4">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <div className="p-2 bg-secondary rounded-lg">
            <Icon className="w-4 h-4 text-foreground/70" />
          </div>
        </div>
        {loading ? (
          <Skeleton className="h-8 w-24 mb-2" />
        ) : (
          <div className="flex items-end justify-between">
            <h3 className={`text-3xl font-bold font-mono tracking-tight ${valueColor}`}>
              {value !== undefined ? value : "—"}
            </h3>
            {trend && (
              <div className={`flex items-center text-xs font-bold ${trendUp ? "text-chart-1" : "text-chart-2"}`}>
                {trendUp ? <ArrowUpRight className="w-3 h-3 mr-1" /> : <ArrowDownRight className="w-3 h-3 mr-1" />}
                {trend}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
