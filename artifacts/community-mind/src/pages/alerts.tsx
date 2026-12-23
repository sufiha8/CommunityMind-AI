import { useListAlerts, useDismissAlert, getListAlertsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Info, Bell, CheckCircle2, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

export function Alerts() {
  const queryClient = useQueryClient();
  const { data: alerts, isLoading } = useListAlerts();
  const dismissMutation = useDismissAlert();

  const handleDismiss = (id: number) => {
    dismissMutation.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAlertsQueryKey() });
        }
      }
    );
  };

  const activeAlerts = alerts?.filter(a => !a.dismissed) || [];
  const dismissedAlerts = alerts?.filter(a => a.dismissed) || [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">System Alerts</h1>
        <p className="text-muted-foreground font-medium mt-1">Real-time notifications requiring operational attention.</p>
      </div>

      <div className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-chart-1 animate-pulse" />
          Active Anomalies ({activeAlerts.length})
        </h2>
        
        {isLoading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => <Skeleton key={i} className="h-24 w-full" />)}
          </div>
        ) : activeAlerts.length === 0 ? (
          <div className="p-8 text-center bg-card border border-dashed border-border rounded-xl">
            <CheckCircle2 className="w-8 h-8 text-chart-1 mx-auto mb-2 opacity-50" />
            <p className="text-muted-foreground font-medium">All systems nominal. No active alerts.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {activeAlerts.map(alert => (
              <AlertItem key={alert.id} alert={alert} onDismiss={handleDismiss} dismissing={dismissMutation.isPending} />
            ))}
          </div>
        )}
      </div>

      {dismissedAlerts.length > 0 && (
        <div className="space-y-4 pt-8 border-t border-border/50">
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Resolved Alerts
          </h2>
          <div className="space-y-3 opacity-60">
            {dismissedAlerts.map(alert => (
              <AlertItem key={alert.id} alert={alert} dismissed />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function AlertItem({ alert, onDismiss, dismissing, dismissed = false }: { alert: any, onDismiss?: (id: number) => void, dismissing?: boolean, dismissed?: boolean }) {
  const isCritical = alert.severity === 'critical';
  const isHigh = alert.severity === 'high';
  
  const Icon = isCritical ? AlertTriangle : isHigh ? Bell : Info;
  const borderColor = isCritical ? 'border-destructive' : isHigh ? 'border-chart-2' : 'border-chart-3';
  const bgColor = isCritical ? 'bg-destructive/5' : isHigh ? 'bg-chart-2/5' : 'bg-chart-3/5';
  const iconColor = isCritical ? 'text-destructive' : isHigh ? 'text-chart-2' : 'text-chart-3';

  return (
    <Card className={`overflow-hidden border-l-4 ${borderColor} ${dismissed ? 'bg-secondary' : bgColor}`}>
      <CardContent className="p-4 flex items-start gap-4">
        <div className={`p-2 rounded-full bg-background border border-border shadow-sm ${iconColor}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-4 mb-1">
            <h3 className="font-bold text-foreground truncate">{alert.title}</h3>
            <span className="text-[10px] font-mono text-muted-foreground whitespace-nowrap">
              {format(new Date(alert.createdAt), 'MMM dd, HH:mm')}
            </span>
          </div>
          <p className="text-sm text-muted-foreground mb-2">{alert.message}</p>
          <div className="flex items-center gap-2">
            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border border-border bg-background ${iconColor}`}>
              {alert.severity}
            </span>
            {alert.location && (
              <span className="text-[10px] font-mono text-muted-foreground bg-secondary px-2 py-0.5 rounded">
                LOC: {alert.location}
              </span>
            )}
          </div>
        </div>
        {!dismissed && onDismiss && (
          <Button 
            variant="ghost" 
            size="sm" 
            className="text-muted-foreground hover:text-foreground hover:bg-background"
            onClick={() => onDismiss(alert.id)}
            disabled={dismissing}
          >
            <X className="w-4 h-4 mr-1" /> Dismiss
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
