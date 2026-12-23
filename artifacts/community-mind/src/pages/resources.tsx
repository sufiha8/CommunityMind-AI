import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users, Truck, DollarSign, Zap, AlertTriangle, CheckCircle2,
  ChevronRight, Loader2, MapPin, ShieldAlert, Lightbulb, Info
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

interface Deployment {
  team: string;
  officers: number;
  vehicles: number;
  budget: number;
  zone: string;
  priority: string;
  tasks: string[];
  reasoning: string;
}

interface AllocationResult {
  summary: string;
  overallRisk: string;
  deployments: Deployment[];
  recommendations: string[];
  warnings: string[];
  generatedAt: string;
}

const FOCUS_OPTIONS = [
  "Infrastructure", "Traffic", "Environmental", "Safety",
  "Health", "Utilities", "Waste", "Flood Risk"
];

const RISK_COLORS: Record<string, string> = {
  critical: "border-destructive bg-destructive/5 text-destructive",
  high: "border-chart-2 bg-chart-2/5 text-chart-2",
  medium: "border-chart-3 bg-chart-3/5 text-chart-3",
  low: "border-chart-1 bg-chart-1/5 text-chart-1",
};

const PRIORITY_BADGE: Record<string, string> = {
  critical: "bg-destructive/10 text-destructive border-destructive/30",
  high: "bg-chart-2/10 text-chart-2 border-chart-2/30",
  medium: "bg-chart-3/10 text-chart-3 border-chart-3/30",
  low: "bg-chart-1/10 text-chart-1 border-chart-1/30",
};

export function Resources() {
  const { toast } = useToast();
  const [officers, setOfficers] = useState("20");
  const [vehicles, setVehicles] = useState("8");
  const [budget, setBudget] = useState("50000");
  const [focusAreas, setFocusAreas] = useState<string[]>([]);

  const { mutate: analyze, data: result, isPending } = useMutation<AllocationResult>({
    mutationFn: async () => {
      const res = await fetch("/api/resources/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          officers: Number(officers),
          vehicles: Number(vehicles),
          budget: Number(budget),
          focusAreas: focusAreas.length > 0 ? focusAreas : undefined,
        }),
      });
      if (!res.ok) throw new Error("Failed to analyze resources");
      return res.json();
    },
    onError: () => toast({ title: "Analysis failed", description: "Could not generate allocation plan.", variant: "destructive" }),
  });

  const toggleFocus = (area: string) => {
    setFocusAreas(prev => prev.includes(area) ? prev.filter(a => a !== area) : [...prev, area]);
  };

  const totalDeployedOfficers = result?.deployments?.reduce((s, d) => s + d.officers, 0) ?? 0;
  const totalDeployedVehicles = result?.deployments?.reduce((s, d) => s + d.vehicles, 0) ?? 0;
  const totalDeployedBudget = result?.deployments?.reduce((s, d) => s + d.budget, 0) ?? 0;

  return (
    <div className="space-y-8 pb-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Resource Allocation</h1>
        <p className="text-muted-foreground font-medium mt-1">
          AI-driven deployment planning based on live complaint patterns and predictions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1 bg-card border-border shadow-sm">
          <CardHeader className="border-b border-border/50 pb-4">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Zap className="w-4 h-4 text-chart-1" />
              Current Resources
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5 space-y-5">
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" /> Officers / Staff Available
              </Label>
              <Input
                type="number" min="0" value={officers}
                onChange={e => setOfficers(e.target.value)}
                className="font-mono"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5" /> Vehicles Available
              </Label>
              <Input
                type="number" min="0" value={vehicles}
                onChange={e => setVehicles(e.target.value)}
                className="font-mono"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5" /> Daily Budget ($)
              </Label>
              <Input
                type="number" min="0" value={budget}
                onChange={e => setBudget(e.target.value)}
                className="font-mono"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Priority Focus Areas
              </Label>
              <div className="flex flex-wrap gap-1.5">
                {FOCUS_OPTIONS.map(area => (
                  <button
                    key={area}
                    onClick={() => toggleFocus(area)}
                    className={`text-xs px-2.5 py-1 rounded-full border font-medium transition-all ${
                      focusAreas.includes(area)
                        ? "bg-chart-3 text-white border-chart-3"
                        : "bg-secondary border-border text-muted-foreground hover:border-chart-3/50"
                    }`}
                  >
                    {area}
                  </button>
                ))}
              </div>
            </div>
            <Button
              className="w-full font-bold"
              onClick={() => analyze()}
              disabled={isPending}
            >
              {isPending ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Analyzing…</>
              ) : (
                <><Zap className="w-4 h-4 mr-2" /> Generate Allocation Plan</>
              )}
            </Button>
            <p className="text-[10px] text-muted-foreground text-center font-mono">
              Powered by Gemini AI • Analyzes live complaint data
            </p>
          </CardContent>
        </Card>

        <div className="lg:col-span-2 space-y-5">
          {!result && !isPending && (
            <div className="h-64 flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-border bg-card text-muted-foreground gap-3">
              <Users className="w-10 h-10 opacity-20" />
              <div>
                <p className="font-medium">Enter your resources and click Generate</p>
                <p className="text-sm mt-1">AI will analyze current complaints and produce a deployment plan</p>
              </div>
            </div>
          )}

          {isPending && (
            <div className="h-64 flex flex-col items-center justify-center text-center rounded-xl border border-border bg-card gap-3">
              <Loader2 className="w-10 h-10 text-chart-3 animate-spin" />
              <div>
                <p className="font-medium text-foreground">Analyzing community data…</p>
                <p className="text-sm text-muted-foreground mt-1">Gemini is reviewing complaints, alerts, and predictions</p>
              </div>
            </div>
          )}

          <AnimatePresence>
            {result && (
              <motion.div className="space-y-5" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <div className={`p-4 rounded-xl border-l-4 ${RISK_COLORS[result.overallRisk] || RISK_COLORS.medium}`}>
                  <div className="flex items-start gap-3">
                    <ShieldAlert className="w-5 h-5 mt-0.5 shrink-0" />
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-sm uppercase tracking-wider">Overall Risk: {result.overallRisk}</span>
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {new Date(result.generatedAt).toLocaleTimeString()}
                        </Badge>
                      </div>
                      <p className="text-sm opacity-90">{result.summary}</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: "Officers Deployed", value: `${totalDeployedOfficers} / ${officers}`, icon: Users },
                    { label: "Vehicles Deployed", value: `${totalDeployedVehicles} / ${vehicles}`, icon: Truck },
                    { label: "Budget Allocated", value: `$${totalDeployedBudget.toLocaleString()}`, icon: DollarSign },
                  ].map(({ label, value, icon: Icon }) => (
                    <Card key={label} className="bg-secondary border-border shadow-none">
                      <CardContent className="p-3">
                        <Icon className="w-4 h-4 text-muted-foreground mb-1" />
                        <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">{label}</p>
                        <p className="text-lg font-mono font-bold mt-0.5">{value}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <div className="space-y-3">
                  <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground">Deployment Plan</h3>
                  {result.deployments?.map((dep, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.08 }}
                    >
                      <Card className="bg-card border-border shadow-sm hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-3 mb-3">
                            <div>
                              <h4 className="font-bold text-foreground">{dep.team}</h4>
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                                <MapPin className="w-3 h-3" /> {dep.zone}
                              </div>
                            </div>
                            <Badge className={`text-[10px] font-bold uppercase border ${PRIORITY_BADGE[dep.priority] || ""}`}>
                              {dep.priority}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-3 gap-2 mb-3">
                            <div className="bg-secondary rounded-lg p-2 text-center">
                              <p className="font-mono font-bold text-sm">{dep.officers}</p>
                              <p className="text-[10px] text-muted-foreground">Officers</p>
                            </div>
                            <div className="bg-secondary rounded-lg p-2 text-center">
                              <p className="font-mono font-bold text-sm">{dep.vehicles}</p>
                              <p className="text-[10px] text-muted-foreground">Vehicles</p>
                            </div>
                            <div className="bg-secondary rounded-lg p-2 text-center">
                              <p className="font-mono font-bold text-sm">${dep.budget?.toLocaleString()}</p>
                              <p className="text-[10px] text-muted-foreground">Budget</p>
                            </div>
                          </div>
                          <ul className="space-y-1 mb-3">
                            {dep.tasks?.map((task, j) => (
                              <li key={j} className="flex items-start gap-2 text-xs text-foreground">
                                <ChevronRight className="w-3 h-3 text-chart-3 mt-0.5 shrink-0" />
                                {task}
                              </li>
                            ))}
                          </ul>
                          <p className="text-xs text-muted-foreground border-t border-border/50 pt-2 flex items-start gap-1.5">
                            <Info className="w-3 h-3 shrink-0 mt-0.5 text-chart-3" />
                            {dep.reasoning}
                          </p>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {result.recommendations?.length > 0 && (
                    <Card className="bg-chart-1/5 border-chart-1/20">
                      <CardHeader className="pb-2 pt-4 px-4">
                        <CardTitle className="text-sm font-bold text-chart-1 flex items-center gap-2">
                          <Lightbulb className="w-4 h-4" /> Recommendations
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="px-4 pb-4">
                        <ul className="space-y-2">
                          {result.recommendations.map((r, i) => (
                            <li key={i} className="flex items-start gap-2 text-xs text-foreground">
                              <CheckCircle2 className="w-3.5 h-3.5 text-chart-1 mt-0.5 shrink-0" />
                              {r}
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  )}
                  {result.warnings?.length > 0 && (
                    <Card className="bg-chart-2/5 border-chart-2/20">
                      <CardHeader className="pb-2 pt-4 px-4">
                        <CardTitle className="text-sm font-bold text-chart-2 flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4" /> Warnings
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="px-4 pb-4">
                        <ul className="space-y-2">
                          {result.warnings.map((w, i) => (
                            <li key={i} className="flex items-start gap-2 text-xs text-foreground">
                              <AlertTriangle className="w-3.5 h-3.5 text-chart-2 mt-0.5 shrink-0" />
                              {w}
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
