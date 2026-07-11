import { useState } from "react";
import { useListIncidents, useCreateIncident, useUpdateIncident } from "@workspace/api-client-react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, CheckCircle2, Circle, Clock, MessageSquareWarning, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { getListIncidentsQueryKey, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";

export function Incidents() {
  const [description, setDescription] = useState("");
  const queryClient = useQueryClient();
  
  const { data: incidents, isLoading } = useListIncidents({}, { query: { refetchInterval: 15000 } });
  const createIncident = useCreateIncident();
  const updateIncident = useUpdateIncident();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    createIncident.mutate({ data: { description } }, {
      onSuccess: () => {
        toast.success("Incident logged and categorized");
        setDescription("");
        queryClient.invalidateQueries({ queryKey: getListIncidentsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
      },
      onError: () => {
        toast.error("Failed to report incident");
      }
    });
  };

  const handleStatusChange = (id: number, currentStatus: string) => {
    const nextStatus = currentStatus === 'open' ? 'in_progress' : currentStatus === 'in_progress' ? 'resolved' : 'open';
    updateIncident.mutate({ id, data: { status: nextStatus as any } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListIncidentsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
      }
    });
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return "text-destructive border-destructive/30 bg-destructive/10";
      case 'high': return "text-orange-500 border-orange-500/30 bg-orange-500/10";
      case 'medium': return "text-warning border-warning/30 bg-warning/10";
      case 'low': return "text-blue-500 border-blue-500/30 bg-blue-500/10";
      default: return "text-muted-foreground border-border";
    }
  };

  const getStatusIcon = (status: string) => {
    switch(status) {
      case 'open': return <Circle size={16} className="text-destructive" />;
      case 'in_progress': return <Clock size={16} className="text-warning" />;
      case 'resolved': return <CheckCircle2 size={16} className="text-success" />;
      default: return null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Incident Response</h1>
        <p className="text-muted-foreground text-lg">Log anomalies and operational issues. The tactical AI will automatically categorize and prioritize entries.</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Reporter */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-card border border-border p-6 rounded-2xl shadow-sm">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <MessageSquareWarning className="text-primary" />
              Log Incident
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Textarea 
                placeholder="Describe the issue in detail... e.g. 'Overcrowding at North Gate entrance 4, fans pushing against barricades.'"
                className="min-h-[150px] bg-background border-border resize-none"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={createIncident.isPending}
              />
              <Button 
                type="submit" 
                className="w-full h-12 text-md font-bold"
                disabled={!description.trim() || createIncident.isPending}
              >
                {createIncident.isPending ? "Analyzing & Logging..." : "Submit to AI"}
              </Button>
            </form>
          </div>

          <div className="bg-secondary/30 border border-border rounded-xl p-5">
            <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground mb-3">How it works</h3>
            <ul className="text-sm text-muted-foreground space-y-2">
              <li className="flex items-start gap-2"><ArrowRight size={16} className="text-primary shrink-0 mt-0.5" /> Type in plain English.</li>
              <li className="flex items-start gap-2"><ArrowRight size={16} className="text-primary shrink-0 mt-0.5" /> AI categorizes into Safety, Medical, etc.</li>
              <li className="flex items-start gap-2"><ArrowRight size={16} className="text-primary shrink-0 mt-0.5" /> AI assigns priority based on context.</li>
              <li className="flex items-start gap-2"><ArrowRight size={16} className="text-primary shrink-0 mt-0.5" /> AI suggests an immediate tactical response.</li>
            </ul>
          </div>
        </div>

        {/* Board */}
        <div className="lg:col-span-2 bg-card border border-border rounded-2xl flex flex-col shadow-sm h-[800px]">
          <div className="p-6 border-b border-border bg-secondary/30 flex justify-between items-center">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <AlertTriangle className="text-warning" />
              Active Incident Board
            </h2>
            <div className="text-sm text-muted-foreground">Live updates enabled</div>
          </div>
          
          <div className="p-6 flex-1 overflow-y-auto space-y-4 bg-background/20">
            {isLoading ? (
              Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-40 w-full rounded-xl bg-secondary" />)
            ) : incidents?.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
                <CheckCircle2 size={64} className="mb-4 text-success opacity-50" />
                <p className="text-lg">No active incidents.</p>
              </div>
            ) : (
              <AnimatePresence>
                {incidents?.map(inc => (
                  <motion.div
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    key={inc.id}
                    className={cn(
                      "p-5 rounded-xl border bg-background transition-colors",
                      inc.status === 'resolved' ? "opacity-60 grayscale border-border" : "border-border shadow-sm"
                    )}
                  >
                    <div className="flex flex-col md:flex-row gap-4 justify-between items-start">
                      <div className="flex-1 space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={cn("px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border", getPriorityColor(inc.priority))}>
                            {inc.priority}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-secondary text-muted-foreground text-[10px] font-bold uppercase tracking-wider border border-border">
                            {inc.category}
                          </span>
                          <span className="text-xs text-muted-foreground font-mono">
                            ID: {inc.id} • {new Date(inc.createdAt).toLocaleTimeString()}
                          </span>
                        </div>
                        
                        <p className="text-foreground text-[15px] leading-relaxed">
                          {inc.description}
                        </p>

                        {inc.recommendedAction && (
                          <div className="bg-primary/5 border border-primary/20 rounded-lg p-3">
                            <p className="text-xs font-semibold text-primary uppercase tracking-wider mb-1">AI Recommendation</p>
                            <p className="text-sm text-foreground/80">{inc.recommendedAction}</p>
                          </div>
                        )}
                      </div>

                      <div className="shrink-0 pt-1">
                        <button
                          onClick={() => handleStatusChange(inc.id, inc.status)}
                          className={cn(
                            "flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm border transition-all",
                            inc.status === 'open' && "bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive hover:text-destructive-foreground",
                            inc.status === 'in_progress' && "bg-warning/10 text-warning border-warning/20 hover:bg-warning hover:text-warning-foreground",
                            inc.status === 'resolved' && "bg-success/10 text-success border-success/20 hover:bg-success hover:text-success-foreground",
                          )}
                        >
                          {getStatusIcon(inc.status)}
                          {inc.status.replace('_', ' ').toUpperCase()}
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
