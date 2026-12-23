import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText, Download, Loader2, CheckCircle2, AlertTriangle,
  TrendingUp, Award, ChevronRight, Calendar, BarChart3, Clock
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

interface ReportStats {
  totalComplaints: number;
  resolved: number;
  resolutionRate: number;
  criticalComplaints: number;
  activeAlerts: number;
  totalAlerts: number;
  predictions: number;
  highConfidencePredictions: number;
  period: { start: string; end: string };
}

interface ReportResult {
  title: string;
  executiveSummary: string;
  keyFindings: string[];
  performanceScore: number;
  performanceLabel: string;
  highlights: string[];
  concerns: string[];
  recommendations: string[];
  nextSteps: string[];
  stats: ReportStats;
  generatedAt: string;
}

const SECTIONS = [
  { id: "complaints", label: "Complaints" },
  { id: "alerts", label: "Alerts" },
  { id: "predictions", label: "Predictions" },
];

const SCORE_COLOR = (score: number) => {
  if (score >= 80) return "text-chart-1";
  if (score >= 60) return "text-chart-3";
  if (score >= 40) return "text-chart-2";
  return "text-destructive";
};

const SCORE_BG = (score: number) => {
  if (score >= 80) return "bg-chart-1";
  if (score >= 60) return "bg-chart-3";
  if (score >= 40) return "bg-chart-2";
  return "bg-destructive";
};

export function Reports() {
  const { toast } = useToast();
  const today = new Date();
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(today.getDate() - 30);

  const [startDate, setStartDate] = useState(thirtyDaysAgo.toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState(today.toISOString().split("T")[0]);
  const [sections, setSections] = useState(["complaints", "alerts", "predictions"]);
  const [reportTitle, setReportTitle] = useState("");

  const { mutate: generate, data: report, isPending } = useMutation<ReportResult>({
    mutationFn: async () => {
      const res = await fetch("/api/reports/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startDate, endDate, sections, reportTitle: reportTitle || undefined }),
      });
      if (!res.ok) throw new Error("Failed to generate report");
      return res.json();
    },
    onError: () => toast({ title: "Generation failed", description: "Could not generate report.", variant: "destructive" }),
  });

  const toggleSection = (id: string) => {
    setSections(prev => prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]);
  };

  const downloadReport = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `community-report-${startDate}-${endDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8 pb-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Executive Reports</h1>
          <p className="text-muted-foreground font-medium mt-1">
            AI-generated performance reports for any time period.
          </p>
        </div>
        {report && (
          <Button variant="outline" onClick={downloadReport} className="gap-2">
            <Download className="w-4 h-4" /> Export JSON
          </Button>
        )}
      </div>

      <Card className="bg-card border-border shadow-sm">
        <CardHeader className="border-b border-border/50 pb-4">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Calendar className="w-4 h-4 text-chart-3" /> Report Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-5 items-end">
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Start Date</Label>
              <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="font-mono" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">End Date</Label>
              <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="font-mono" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Include Sections</Label>
              <div className="flex gap-2">
                {SECTIONS.map(s => (
                  <button
                    key={s.id}
                    onClick={() => toggleSection(s.id)}
                    className={`text-xs px-2.5 py-1.5 rounded-lg border font-medium transition-all ${
                      sections.includes(s.id)
                        ? "bg-chart-3 text-white border-chart-3"
                        : "bg-secondary border-border text-muted-foreground hover:border-chart-3/50"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Custom Title (optional)</Label>
              <Input
                placeholder="e.g. Q2 Operations Report"
                value={reportTitle}
                onChange={e => setReportTitle(e.target.value)}
              />
            </div>
          </div>
          <div className="mt-4 flex gap-3">
            <Button onClick={() => generate()} disabled={isPending || sections.length === 0} className="gap-2">
              {isPending ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating…</> : <><FileText className="w-4 h-4" /> Generate Report</>}
            </Button>
            <p className="text-xs text-muted-foreground self-center font-mono">
              Gemini AI writes an executive-level analysis from your data
            </p>
          </div>
        </CardContent>
      </Card>

      {isPending && (
        <div className="h-48 flex flex-col items-center justify-center text-center rounded-xl border border-border bg-card gap-3">
          <Loader2 className="w-10 h-10 text-chart-3 animate-spin" />
          <div>
            <p className="font-medium text-foreground">Drafting your report…</p>
            <p className="text-sm text-muted-foreground mt-1">Gemini is analyzing community performance data</p>
          </div>
        </div>
      )}

      <AnimatePresence>
        {report && (
          <motion.div className="space-y-6" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            <div className="border border-border rounded-2xl overflow-hidden shadow-sm">
              <div className="bg-primary p-6 text-primary-foreground">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-mono opacity-60 uppercase tracking-widest mb-2">CommunityMind AI — Official Report</p>
                    <h2 className="text-2xl font-bold tracking-tight">{report.title}</h2>
                    <p className="text-sm opacity-70 mt-1 font-mono">
                      {new Date(report.stats.period.start).toLocaleDateString()} — {new Date(report.stats.period.end).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-center shrink-0">
                    <div className={`text-4xl font-mono font-bold ${SCORE_COLOR(report.performanceScore)}`}>
                      {report.performanceScore}
                    </div>
                    <div className={`text-xs font-bold mt-1 ${SCORE_COLOR(report.performanceScore)}`}>
                      {report.performanceLabel}
                    </div>
                    <div className="w-16 h-1 rounded-full bg-white/10 mt-2 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${SCORE_BG(report.performanceScore)}`}
                        style={{ width: `${report.performanceScore}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 bg-card">
                <p className="text-sm text-muted-foreground leading-relaxed border-l-4 border-chart-3 pl-4">
                  {report.executiveSummary}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Complaints", value: report.stats.totalComplaints, icon: FileText, sub: `${report.stats.resolved} resolved` },
                { label: "Resolution Rate", value: `${report.stats.resolutionRate}%`, icon: TrendingUp, sub: "of all complaints" },
                { label: "Alerts Generated", value: report.stats.totalAlerts, icon: AlertTriangle, sub: `${report.stats.activeAlerts} still active` },
                { label: "AI Predictions", value: report.stats.predictions, icon: BarChart3, sub: `${report.stats.highConfidencePredictions} high-confidence` },
              ].map(({ label, value, icon: Icon, sub }) => (
                <Card key={label} className="bg-secondary border-border shadow-none">
                  <CardContent className="p-4">
                    <Icon className="w-4 h-4 text-muted-foreground mb-2" />
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
                    <p className="text-2xl font-mono font-bold mt-0.5 text-foreground">{value}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{sub}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="bg-card border-border shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <Award className="w-4 h-4 text-chart-3" /> Key Findings
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {report.keyFindings?.map((f, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm">
                      <Badge variant="outline" className="font-mono shrink-0 text-[10px] mt-0.5">{i + 1}</Badge>
                      {f}
                    </div>
                  ))}
                </CardContent>
              </Card>

              <div className="space-y-4">
                <Card className="bg-chart-1/5 border-chart-1/20">
                  <CardHeader className="pb-2 pt-4 px-4">
                    <CardTitle className="text-sm font-bold text-chart-1 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4" /> Highlights
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 space-y-1.5">
                    {report.highlights?.map((h, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs">
                        <CheckCircle2 className="w-3 h-3 text-chart-1 mt-0.5 shrink-0" /> {h}
                      </div>
                    ))}
                  </CardContent>
                </Card>
                <Card className="bg-chart-2/5 border-chart-2/20">
                  <CardHeader className="pb-2 pt-4 px-4">
                    <CardTitle className="text-sm font-bold text-chart-2 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4" /> Areas of Concern
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 space-y-1.5">
                    {report.concerns?.map((c, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs">
                        <AlertTriangle className="w-3 h-3 text-chart-2 mt-0.5 shrink-0" /> {c}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="bg-card border-border shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Recommendations</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {report.recommendations?.map((r, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm">
                      <ChevronRight className="w-4 h-4 text-chart-3 mt-0.5 shrink-0" /> {r}
                    </div>
                  ))}
                </CardContent>
              </Card>
              <Card className="bg-card border-border shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <Clock className="w-4 h-4" /> Next Steps
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {report.nextSteps?.map((s, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm">
                      <Badge variant="outline" className="font-mono shrink-0 text-[10px] mt-0.5">{i + 1}</Badge>
                      {s}
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            <div className="text-center text-xs text-muted-foreground font-mono border-t border-border pt-4">
              Generated by CommunityMind AI • {new Date(report.generatedAt).toLocaleString()} • Powered by Gemini 2.5 Flash
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
