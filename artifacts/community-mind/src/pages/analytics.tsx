import { useListPredictions, useGetPredictionCategories } from "@workspace/api-client-react";
import { Activity, AlertTriangle, TrendingUp, TrendingDown, Minus, Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function Analytics() {
  const { data: categories, isLoading: loadingCats } = useGetPredictionCategories();
  const { data: predictions, isLoading: loadingPreds } = useListPredictions();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Predictive Intelligence</h1>
        <p className="text-muted-foreground font-medium mt-1">AI-driven forecasts for urban events and resource needs.</p>
      </div>

      {loadingPreds ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-64 w-full rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {predictions?.map((pred) => (
            <PredictionCard key={pred.id} prediction={pred} />
          ))}
          {predictions?.length === 0 && (
            <div className="col-span-full p-12 text-center text-muted-foreground bg-card border border-border rounded-xl">
              No predictive models currently generating data.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PredictionCard({ prediction }: { prediction: any }) {
  const isUp = prediction.trend === 'up';
  const isDown = prediction.trend === 'down';
  const isCritical = prediction.severity === 'critical' || prediction.severity === 'high';
  
  // Format values
  const current = Number(prediction.currentValue).toLocaleString();
  const predicted = Number(prediction.predictedValue).toLocaleString();
  const diff = ((prediction.predictedValue - prediction.currentValue) / prediction.currentValue * 100).toFixed(1);

  return (
    <Card className={`relative overflow-hidden border transition-all hover:shadow-md ${
      isCritical ? "border-destructive/50 bg-destructive/5" : "border-border bg-card"
    }`}>
      {isCritical && (
        <div className="absolute top-0 left-0 w-full h-1 bg-destructive" />
      )}
      <CardHeader className="pb-2 flex flex-row justify-between items-start">
        <div>
          <Badge variant="outline" className="mb-2 font-mono text-[10px] uppercase bg-secondary text-secondary-foreground border-border">
            {prediction.category.replace('_', ' ')}
          </Badge>
          <CardTitle className="text-lg font-bold">{prediction.metric}</CardTitle>
        </div>
        {isCritical && <AlertTriangle className="w-5 h-5 text-destructive" />}
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4 my-4 p-4 rounded-lg bg-background border border-border/50">
          <div>
            <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider mb-1">Current</p>
            <p className="text-xl font-mono font-bold text-foreground">
              {current} <span className="text-xs text-muted-foreground">{prediction.unit}</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider mb-1 flex items-center gap-1">
              Forecast <Tooltip><TooltipTrigger><Info className="w-3 h-3"/></TooltipTrigger><TooltipContent>48hr Prediction Window</TooltipContent></Tooltip>
            </p>
            <p className={`text-xl font-mono font-bold flex items-center gap-1 ${isCritical ? "text-destructive" : "text-chart-3"}`}>
              {predicted} <span className="text-xs opacity-70">{prediction.unit}</span>
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground font-medium">Trend Analysis</span>
            <div className={`flex items-center font-bold font-mono text-xs ${
              isUp ? "text-destructive" : isDown ? "text-chart-1" : "text-muted-foreground"
            }`}>
              {isUp ? <TrendingUp className="w-3 h-3 mr-1" /> : isDown ? <TrendingDown className="w-3 h-3 mr-1" /> : <Minus className="w-3 h-3 mr-1" />}
              {Number(diff) > 0 ? '+' : ''}{diff}%
            </div>
          </div>
          
          <div className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground font-medium">AI Confidence</span>
            <span className="font-mono text-xs font-bold">{(prediction.confidence * 100).toFixed(0)}%</span>
          </div>

          <div className="pt-3 border-t border-border/50">
            <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
              <span className="font-bold text-foreground">Insight: </span>
              {prediction.explanation}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
