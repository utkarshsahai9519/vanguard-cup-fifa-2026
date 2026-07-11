import { useState } from "react";
import { useListTelemetry, useListZones } from "@workspace/api-client-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";
import { Activity, Radio } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function Telemetry() {
  const [selectedMetric, setSelectedMetric] = useState<string>("crowd_density");
  const { data: telemetry, isLoading: isLoadingTelemetry } = useListTelemetry({ query: { refetchInterval: 10000 } });
  const { data: zones } = useListZones();

  const metrics = [
    { id: "crowd_density", label: "Crowd Density", unit: "%" },
    { id: "wait_time", label: "Wait Times", unit: "min" },
    { id: "concession_level", label: "Concession Demand", unit: "%" },
    { id: "waste_accumulation", label: "Waste Accum.", unit: "%" },
    { id: "transit_congestion", label: "Transit Load", unit: "%" },
  ];

  // Group telemetry by zone for the selected metric
  const filteredData = telemetry?.filter(t => t.metricType === selectedMetric) || [];
  
  // Create a time-series array for charts
  // Assuming the API returns latest snapshot per zone, we'll format it as a bar/snapshot chart for now,
  // or simulate a timeseries if timestamp is varied. Since listTelemetry returns latest across all zones,
  // we will map it to show a comparison between zones.
  const chartData = filteredData.map(t => ({
    name: t.zoneName,
    value: t.value,
    fullData: t
  }));

  return (
    <div className="space-y-6">
      <div className="mb-8 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <Radio className="text-primary animate-pulse" />
            Live Telemetry
          </h1>
          <p className="text-muted-foreground text-lg">Deep dive into stadium sensor data and analytics.</p>
        </div>
        <div className="flex items-center gap-2 bg-secondary/50 px-3 py-1.5 rounded-full border border-border">
          <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
          <span className="text-xs font-mono text-muted-foreground">SENSORS ONLINE</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {metrics.map(m => (
          <button
            key={m.id}
            onClick={() => setSelectedMetric(m.id)}
            className={cn(
              "px-4 py-2 rounded-lg font-medium text-sm transition-all border",
              selectedMetric === m.id 
                ? "bg-primary text-primary-foreground border-primary shadow-[0_0_15px_rgba(0,184,255,0.3)]" 
                : "bg-card border-border text-muted-foreground hover:bg-secondary"
            )}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Chart */}
        <div className="lg:col-span-2 bg-card border border-border p-6 rounded-2xl shadow-sm h-[500px] flex flex-col">
          <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
            <Activity size={20} className="text-primary" />
            {metrics.find(m => m.id === selectedMetric)?.label} across Zones
          </h2>
          
          <div className="flex-1 w-full min-h-[300px]">
            {isLoadingTelemetry ? (
              <Skeleton className="w-full h-full rounded-xl bg-secondary" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis 
                    dataKey="name" 
                    stroke="hsl(var(--muted-foreground))" 
                    fontSize={12} 
                    tickLine={false}
                    axisLine={false}
                    dy={10}
                  />
                  <YAxis 
                    stroke="hsl(var(--muted-foreground))" 
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    dx={-10}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                    itemStyle={{ color: 'hsl(var(--foreground))' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="value" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={3}
                    fillOpacity={1} 
                    fill="url(#colorValue)" 
                    animationDuration={1000}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Readings List */}
        <div className="bg-card border border-border rounded-2xl flex flex-col shadow-sm h-[500px]">
          <div className="p-5 border-b border-border bg-secondary/30">
            <h3 className="font-semibold text-lg">Raw Feed</h3>
          </div>
          <div className="p-4 flex-1 overflow-y-auto space-y-3 bg-background/20">
            {isLoadingTelemetry ? (
              Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl bg-secondary" />)
            ) : (
              chartData.sort((a,b) => b.value - a.value).map((item, idx) => (
                <div key={idx} className="bg-background border border-border rounded-xl p-4 flex justify-between items-center">
                  <div>
                    <h4 className="font-bold text-white text-sm">{item.name}</h4>
                    <span className="text-[10px] text-muted-foreground font-mono mt-1 block">
                      {new Date(item.fullData.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <div className="text-xl font-bold font-mono text-primary">
                    {item.value}<span className="text-sm text-muted-foreground ml-1">{metrics.find(m => m.id === selectedMetric)?.unit}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
