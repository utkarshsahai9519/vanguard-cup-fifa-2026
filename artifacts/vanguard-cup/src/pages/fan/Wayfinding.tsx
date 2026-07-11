import { useListZones } from "@workspace/api-client-react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Users, Clock, Navigation, X, ChevronRight, MapPin, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

// ── Zone definitions: position + shape on the SVG map ────────────────────────
const ZONE_SHAPES: Record<string, {
  path: string;
  labelX: number;
  labelY: number;
  entryGate: string;
  directions: string[];
}> = {
  "North Stand": {
    path: "M 80 30 L 320 30 L 300 110 L 100 110 Z",
    labelX: 200, labelY: 72,
    entryGate: "North Gate",
    directions: ["Enter via North Gate (top entrance)", "Head straight through Gate N1 or N2", "Seats are directly ahead past the concourse"],
  },
  "South Stand": {
    path: "M 100 290 L 300 290 L 320 370 L 80 370 Z",
    labelX: 200, labelY: 330,
    entryGate: "South Gate",
    directions: ["Enter via South Gate (bottom entrance)", "Follow South Concourse signs", "Seats accessible via staircases S1–S4"],
  },
  "East Stand": {
    path: "M 310 110 L 380 120 L 380 280 L 310 290 Z",
    labelX: 345, labelY: 200,
    entryGate: "East Gate",
    directions: ["Enter via East Gate (right side)", "Follow East Corridor to your section", "Lifts available at EL-1 and EL-2"],
  },
  "West Stand": {
    path: "M 20 120 L 90 110 L 90 290 L 20 280 Z",
    labelX: 55, labelY: 200,
    entryGate: "West Gate",
    directions: ["Enter via West Gate (left side)", "West Concourse connects all tiers", "Accessible seating in rows W1–W3"],
  },
  "Concourse A": {
    path: "M 100 110 L 140 130 L 140 270 L 100 290 L 90 290 L 90 110 Z",
    labelX: 116, labelY: 200,
    entryGate: "North Gate or West Gate",
    directions: ["Access from North or West Gate", "Concourse A runs along the west inner ring", "Food stalls at A4, A7, A12 · Restrooms at A6, A11"],
  },
  "Concourse B": {
    path: "M 260 130 L 300 110 L 310 110 L 310 290 L 300 290 L 260 270 Z",
    labelX: 282, labelY: 200,
    entryGate: "North Gate or East Gate",
    directions: ["Access from North or East Gate", "Concourse B runs along the east inner ring", "Food stalls at B3, B8, B14 · ATM at B10"],
  },
  "VIP Section": {
    path: "M 160 150 L 240 150 L 240 250 L 160 250 Z",
    labelX: 200, labelY: 200,
    entryGate: "VIP Entrance (Gate V)",
    directions: ["VIP Entrance is on the north-east corner", "Show VIP pass at Gate V for express entry", "Private elevators PL-1/PL-2 to Skybox level", "Concierge desk open 90 min before kickoff"],
  },
  "Media Zone": {
    path: "M 155 115 L 245 115 L 245 148 L 155 148 Z",
    labelX: 200, labelY: 133,
    entryGate: "Press Gate (Gate P)",
    directions: ["Press credentials required at Gate P", "Media centre is in the North Stand lower deck", "Mixed zone access after final whistle"],
  },
  "Family Zone": {
    path: "M 155 252 L 245 252 L 245 285 L 155 285 Z",
    labelX: 200, labelY: 270,
    entryGate: "South Gate — Family Entrance",
    directions: ["Family Entrance has dedicated lanes (no queues)", "Nursing room & baby-change at South Concourse SC-7", "Play area for under-8s near Gate S3"],
  },
  "Food Court": {
    path: "M 140 130 L 165 148 L 165 252 L 140 270 Z",
    labelX: 152, labelY: 200,
    entryGate: "Concourse A or B",
    directions: ["Food Court circles the inner concourse", "Main Food Hall between sections A & B", "Halal, Vegan, and Allergen-free options marked in blue"],
  },
};

// Map from DB zone name → ZONE_SHAPES key (handles minor name mismatches)
function matchShape(name: string) {
  const key = Object.keys(ZONE_SHAPES).find(
    (k) => k.toLowerCase() === name.toLowerCase() || name.toLowerCase().includes(k.toLowerCase().split(" ")[0].toLowerCase())
  );
  return key ? ZONE_SHAPES[key] : null;
}

// ── Path overlay: animated dashed route from "You Are Here" to the zone ─────
function RoutePath({ zoneKey }: { zoneKey: string }) {
  const shape = ZONE_SHAPES[zoneKey];
  if (!shape) return null;
  const tx = shape.labelX;
  const ty = shape.labelY;
  // "You Are Here" is the Main Entrance dot at 200, 420
  return (
    <motion.line
      x1="200" y1="410"
      x2={tx} y2={ty}
      stroke="#00b8ff"
      strokeWidth="2.5"
      strokeDasharray="6 4"
      strokeLinecap="round"
      initial={{ pathLength: 0, opacity: 0 }}
      animate={{ pathLength: 1, opacity: 1 }}
      transition={{ duration: 0.7, ease: "easeOut" }}
    />
  );
}

// ── Density helpers ───────────────────────────────────────────────────────────
function getDensityFill(score: number) {
  if (score < 50) return "#22c55e";   // green
  if (score <= 75) return "#f59e0b";  // amber
  return "#ef4444";                    // red
}
function getDensityStroke(score: number) {
  if (score < 50) return "#16a34a";
  if (score <= 75) return "#d97706";
  return "#dc2626";
}

// ── Main component ────────────────────────────────────────────────────────────
export function Wayfinding() {
  const { data: zones, isLoading } = useListZones({ query: { refetchInterval: 30000 } });
  const [selected, setSelected] = useState<string | null>(null);

  const selectedZone = zones?.find((z) => z.name === selected);
  const selectedShape = selected ? ZONE_SHAPES[selected] ?? null : null;

  return (
    <div className="space-y-6">
      <div className="mb-4">
        <h1 className="text-3xl font-bold text-white mb-2">Interactive Wayfinding</h1>
        <p className="text-muted-foreground text-lg">
          Tap any zone on the map or the list below — your route will be shown instantly.
        </p>
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        {/* ── SVG Stadium Map ── */}
        <div className="lg:col-span-3 bg-card border border-border rounded-2xl p-4 md:p-6 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <MapPin size={14} className="text-primary" />
              Stadium Map — tap a zone
            </h2>
            <div className="flex gap-3 text-[11px] font-medium">
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />Clear</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />Busy</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" />Crowded</span>
            </div>
          </div>

          <div className="relative w-full" style={{ paddingBottom: "96%" }}>
            <svg
              viewBox="0 0 400 430"
              className="absolute inset-0 w-full h-full"
              style={{ fontFamily: "inherit" }}
            >
              {/* Pitch */}
              <rect x="140" y="148" width="120" height="104" rx="4" fill="#1a3a1a" stroke="#2d6a2d" strokeWidth="1.5" />
              <rect x="156" y="160" width="88" height="80" rx="2" fill="none" stroke="#2d6a2d" strokeWidth="0.8" />
              <circle cx="200" cy="200" r="16" fill="none" stroke="#2d6a2d" strokeWidth="0.8" />
              <line x1="200" y1="148" x2="200" y2="252" stroke="#2d6a2d" strokeWidth="0.8" />
              <text x="200" y="205" textAnchor="middle" fill="#2d6a2d" fontSize="7" fontWeight="600">PITCH</text>

              {/* Render each zone */}
              {Object.entries(ZONE_SHAPES).map(([key, shape]) => {
                const zone = zones?.find((z) => z.name === key);
                const score = zone?.currentDensityScore ?? 40;
                const isActive = selected === key;
                return (
                  <g key={key} onClick={() => setSelected(isActive ? null : key)} style={{ cursor: "pointer" }}>
                    <path
                      d={shape.path}
                      fill={isActive ? `${getDensityFill(score)}33` : `${getDensityFill(score)}18`}
                      stroke={isActive ? getDensityFill(score) : getDensityStroke(score)}
                      strokeWidth={isActive ? 2 : 1}
                      style={{ transition: "all 0.2s" }}
                    />
                    {isActive && (
                      <path
                        d={shape.path}
                        fill="none"
                        stroke={getDensityFill(score)}
                        strokeWidth="2"
                        strokeDasharray="4 2"
                        opacity="0.6"
                      />
                    )}
                    <text
                      x={shape.labelX}
                      y={shape.labelY - 5}
                      textAnchor="middle"
                      fill={isActive ? "#ffffff" : "#94a3b8"}
                      fontSize={key === "Media Zone" || key === "Family Zone" || key === "Food Court" ? "6.5" : "7.5"}
                      fontWeight={isActive ? "700" : "500"}
                      style={{ pointerEvents: "none", transition: "all 0.2s" }}
                    >
                      {key}
                    </text>
                    {zone && (
                      <text
                        x={shape.labelX}
                        y={shape.labelY + 8}
                        textAnchor="middle"
                        fill={getDensityFill(score)}
                        fontSize="6"
                        fontWeight="600"
                        style={{ pointerEvents: "none" }}
                      >
                        {score}%
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Route path overlay */}
              <AnimatePresence>
                {selected && <RoutePath key={selected} zoneKey={selected} />}
              </AnimatePresence>

              {/* You Are Here pin */}
              <g>
                <circle cx="200" cy="410" r="7" fill="#00b8ff" opacity="0.2" />
                <circle cx="200" cy="410" r="4" fill="#00b8ff" />
                <text x="215" y="414" fill="#94a3b8" fontSize="6.5" fontWeight="500">You Are Here</text>
              </g>

              {/* Gate labels */}
              {[
                { x: 200, y: 18, label: "North Gate" },
                { x: 200, y: 390, label: "Main Entrance" },
                { x: 396, y: 200, label: "East Gate", rotate: -90 },
                { x: 4, y: 200, label: "West Gate", rotate: 90 },
              ].map((g) => (
                <text
                  key={g.label}
                  x={g.x}
                  y={g.y}
                  textAnchor="middle"
                  fill="#475569"
                  fontSize="6"
                  fontWeight="500"
                  transform={g.rotate ? `rotate(${g.rotate}, ${g.x}, ${g.y})` : undefined}
                >
                  {g.label}
                </text>
              ))}
            </svg>
          </div>
        </div>

        {/* ── Right panel: Route detail + Zone list ── */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          {/* Route card */}
          <AnimatePresence mode="wait">
            {selected && selectedShape && (
              <motion.div
                key={selected}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-card border border-primary/30 rounded-2xl p-5 shadow-[0_0_24px_rgba(0,184,255,0.08)]"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Navigation size={16} className="text-primary shrink-0" />
                    <h3 className="font-bold text-white text-base">{selected}</h3>
                  </div>
                  <button onClick={() => setSelected(null)} className="text-muted-foreground hover:text-white transition-colors">
                    <X size={16} />
                  </button>
                </div>

                {selectedZone && (
                  <div className="flex gap-3 mb-4">
                    <div className="flex-1 bg-background rounded-lg p-2.5 text-center">
                      <p className="text-xs text-muted-foreground mb-0.5">Density</p>
                      <p className="font-mono font-bold text-lg" style={{ color: getDensityFill(selectedZone.currentDensityScore ?? 0) }}>
                        {selectedZone.currentDensityScore}%
                      </p>
                    </div>
                    <div className="flex-1 bg-background rounded-lg p-2.5 text-center">
                      <p className="text-xs text-muted-foreground mb-0.5">Wait</p>
                      <p className="font-mono font-bold text-lg text-white">{selectedZone.waitTimeMins}m</p>
                    </div>
                    <div className="flex-1 bg-background rounded-lg p-2.5 text-center">
                      <p className="text-xs text-muted-foreground mb-0.5">Status</p>
                      <p className={cn(
                        "text-xs font-bold uppercase",
                        selectedZone.status === "normal" && "text-emerald-400",
                        selectedZone.status === "busy" && "text-amber-400",
                        selectedZone.status === "critical" && "text-red-400",
                        selectedZone.status === "closed" && "text-muted-foreground",
                      )}>
                        {selectedZone.status}
                      </p>
                    </div>
                  </div>
                )}

                <div className="mb-3">
                  <p className="text-xs text-muted-foreground mb-1.5 font-medium uppercase tracking-wider">Entry Gate</p>
                  <p className="text-sm text-primary font-semibold">{selectedShape.entryGate}</p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground mb-2 font-medium uppercase tracking-wider">Route Directions</p>
                  <ol className="space-y-2">
                    {selectedShape.directions.map((step, i) => (
                      <li key={i} className="flex gap-2.5 text-sm text-foreground">
                        <span className="shrink-0 w-5 h-5 rounded-full bg-primary/20 border border-primary/30 text-primary text-[10px] font-bold flex items-center justify-center">
                          {i + 1}
                        </span>
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>
              </motion.div>
            )}

            {!selected && (
              <motion.div
                key="hint"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="bg-card border border-dashed border-border rounded-2xl p-5 flex flex-col items-center justify-center text-center gap-2 min-h-[140px]"
              >
                <Navigation size={22} className="text-primary/40" />
                <p className="text-muted-foreground text-sm">Select a zone on the map<br />to see your route</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Zone list */}
          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-border bg-secondary/30">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <AlertCircle size={13} className="text-primary" />
                All Zones — Live Status
              </h3>
            </div>
            <div className="divide-y divide-border max-h-[380px] overflow-y-auto">
              {isLoading
                ? Array(5).fill(0).map((_, i) => <div key={i} className="p-3"><Skeleton className="h-10 w-full rounded-lg bg-secondary" /></div>)
                : zones?.map((zone, index) => {
                    const shape = matchShape(zone.name);
                    const score = zone.currentDensityScore ?? 0;
                    const isActive = selected === zone.name;
                    return (
                      <motion.button
                        key={zone.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: index * 0.03 }}
                        onClick={() => setSelected(isActive ? null : zone.name)}
                        className={cn(
                          "w-full flex items-center gap-3 px-4 py-3 text-left transition-all hover:bg-secondary/50",
                          isActive && "bg-primary/5 border-l-2 border-primary"
                        )}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: getDensityFill(score) }}
                        />
                        <span className="flex-1 text-sm font-medium text-white">{zone.name}</span>
                        <span className="text-xs text-muted-foreground font-mono">{zone.waitTimeMins}m wait</span>
                        {shape && (
                          <ChevronRight size={13} className={cn("text-muted-foreground transition-transform", isActive && "text-primary rotate-90")} />
                        )}
                      </motion.button>
                    );
                  })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
