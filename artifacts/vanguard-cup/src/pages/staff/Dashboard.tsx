import { useGetDashboardSummary, useListZones } from "@workspace/api-client-react";
import { Activity, AlertOctagon, Users, Clock, ShieldAlert, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { Link } from "wouter";

export function StaffDashboard() {
  const { data: summary, isLoading } = useGetDashboardSummary({ query: { refetchInterval: 30000 } });
  const { data: zones } = useListZones({ query: { refetchInterval: 30000 } });

  const getMetricColor = (value: number, type: 'density' | 'wait') => {
    if (type === 'density') {
      return value > 75 ? 'text-destructive' : value > 50 ? 'text-warning' : 'text-success';
    }
    return value > 30 ? 'text-destructive' : value > 15 ? 'text-warning' : 'text-success';
  };

  if (isLoading || !summary) {
    return (
      <div className="space-y-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Command Center</h1>
          <Skeleton className="h-6 w-1/3 bg-secondary" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 rounded-xl bg-secondary" />)}
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          <Skeleton className="h-96 rounded-xl bg-secondary" />
          <Skeleton className="h-96 rounded-xl bg-secondary" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Command Center</h1>
        <p className="text-muted-foreground text-lg">Real-time tactical overview of stadium operations. Monitor critical metrics and high-priority incidents.</p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }} className="bg-card border border-border p-6 rounded-2xl shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 p-6 opacity-10 text-primary"><Activity size={64} /></div>
          <p className="text-muted-foreground font-medium mb-2">Avg Stadium Density</p>
          <div className="flex items-baseline gap-2">
            <h2 className={cn("text-4xl font-bold font-mono tracking-tight", getMetricColor(summary.avgDensity, 'density'))}>
              {summary.avgDensity.toFixed(1)}%
            </h2>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-card border border-border p-6 rounded-2xl shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 p-6 opacity-10 text-primary"><Clock size={64} /></div>
          <p className="text-muted-foreground font-medium mb-2">Avg Wait Time</p>
          <div className="flex items-baseline gap-2">
            <h2 className={cn("text-4xl font-bold font-mono tracking-tight", getMetricColor(summary.avgWaitTime, 'wait'))}>
              {summary.avgWaitTime.toFixed(0)}m
            </h2>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-card border border-border p-6 rounded-2xl shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 p-6 opacity-10 text-destructive"><AlertOctagon size={64} /></div>
          <p className="text-muted-foreground font-medium mb-2">Open Incidents</p>
          <div className="flex items-baseline gap-2">
            <h2 className="text-4xl font-bold font-mono tracking-tight text-white">{summary.openIncidents}</h2>
            {summary.criticalIncidents > 0 && (
              <span className="text-sm font-medium text-destructive px-2 py-1 bg-destructive/10 rounded-full border border-destructive/20">
                {summary.criticalIncidents} CRITICAL
              </span>
            )}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-card border border-border p-6 rounded-2xl shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 p-6 opacity-10 text-warning"><Users size={64} /></div>
          <p className="text-muted-foreground font-medium mb-2">Zone Status</p>
          <div className="flex items-baseline gap-2">
            <h2 className="text-4xl font-bold font-mono tracking-tight text-white">{summary.criticalZones + summary.busyZones}</h2>
            <span className="text-sm font-medium text-muted-foreground">/ {summary.totalZones} Elevated</span>
          </div>
        </motion.div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Zone Alerts */}
        <div className="bg-card border border-border rounded-2xl flex flex-col shadow-sm h-[500px]">
          <div className="p-6 border-b border-border flex justify-between items-center bg-secondary/30">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <ShieldAlert className="text-warning" size={20} />
              Zone Alerts
            </h3>
            <Link href="/staff/telemetry" className="text-sm text-primary hover:underline font-medium">View Telemetry</Link>
          </div>
          <div className="p-4 flex-1 overflow-y-auto space-y-3 bg-background/20">
            {summary.zoneAlerts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
                <CheckCircle2 size={48} className="mb-4 text-success opacity-50" />
                <p>All zones operating within normal parameters.</p>
              </div>
            ) : (
              summary.zoneAlerts.map(zone => (
                <div key={zone.id} className="p-4 rounded-xl border bg-background border-border flex justify-between items-center">
                  <div>
                    <h4 className="font-bold text-white">{zone.name}</h4>
                    <p className="text-sm text-muted-foreground mt-1">Density: {zone.currentDensityScore}% • Wait: {zone.waitTimeMins}m</p>
                  </div>
                  <div className={cn(
                    "px-3 py-1 rounded text-xs font-bold uppercase tracking-wider border",
                    zone.status === 'critical' ? "bg-destructive/10 text-destructive border-destructive/20" : "bg-warning/10 text-warning border-warning/20"
                  )}>
                    {zone.status}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Incidents */}
        <div className="bg-card border border-border rounded-2xl flex flex-col shadow-sm h-[500px]">
          <div className="p-6 border-b border-border flex justify-between items-center bg-secondary/30">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <AlertOctagon className="text-destructive" size={20} />
              Recent Incidents
            </h3>
            <Link href="/staff/incidents" className="text-sm text-primary hover:underline font-medium">Manage Board</Link>
          </div>
          <div className="p-4 flex-1 overflow-y-auto space-y-3 bg-background/20">
            {summary.recentIncidents.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
                <CheckCircle2 size={48} className="mb-4 text-success opacity-50" />
                <p>No active incidents.</p>
              </div>
            ) : (
              summary.recentIncidents.map(inc => (
                <div key={inc.id} className="p-4 rounded-xl border bg-background border-border">
                  <div className="flex justify-between items-start mb-2">
                    <span className={cn(
                      "text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded border",
                      inc.priority === 'critical' && "bg-destructive/10 text-destructive border-destructive/20",
                      inc.priority === 'high' && "bg-orange-500/10 text-orange-500 border-orange-500/20",
                      inc.priority === 'medium' && "bg-warning/10 text-warning border-warning/20",
                      inc.priority === 'low' && "bg-blue-500/10 text-blue-500 border-blue-500/20",
                    )}>
                      {inc.priority} PRIORITY
                    </span>
                    <span className="text-xs text-muted-foreground uppercase">{inc.category}</span>
                  </div>
                  <p className="text-sm text-foreground line-clamp-2">{inc.description}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
