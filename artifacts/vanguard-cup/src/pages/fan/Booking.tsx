import { useState } from "react";
import { useUser } from "@clerk/react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Ticket, CheckCircle2, XCircle, AlertTriangle,
  Trophy, Users, Star, ChevronRight, Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

// ── Stadium layout ─────────────────────────────────────────────────────────
const SECTIONS: Record<string, { label: string; color: string; rows: number; seatsPerRow: number; priceLabel: string; description: string }> = {
  A: { label: "North Stand", color: "bg-primary/20 border-primary/40 text-primary", rows: 10, seatsPerRow: 12, priceLabel: "Standard", description: "Full pitch view, great atmosphere" },
  B: { label: "South Stand", color: "bg-primary/20 border-primary/40 text-primary", rows: 10, seatsPerRow: 12, priceLabel: "Standard", description: "Behind the goal, electric energy" },
  C: { label: "East Terrace", color: "bg-violet-500/20 border-violet-500/40 text-violet-400", rows: 8, seatsPerRow: 10, priceLabel: "Premium", description: "Side-line view, excellent sightlines" },
  D: { label: "West Terrace", color: "bg-violet-500/20 border-violet-500/40 text-violet-400", rows: 8, seatsPerRow: 10, priceLabel: "Premium", description: "Side-line, covered seating" },
  VIP: { label: "VIP Skybox", color: "bg-amber-400/20 border-amber-400/40 text-amber-400", rows: 4, seatsPerRow: 8, priceLabel: "VIP", description: "Skybox suites with hospitality" },
};

type TakenSeat = { section: string; rowLabel: string; seatNumber: number; clerkUserId: string };
type Booking = { id: number; section: string; rowLabel: string; seatNumber: number; matchId: string; status: string; createdAt: string };

// ── API helpers ────────────────────────────────────────────────────────────
async function apiFetch(path: string, options?: RequestInit) {
  const res = await fetch(`${basePath}/api${path}`, { credentials: "include", ...options });
  if (!res.ok) { const e = await res.json().catch(() => ({ error: res.statusText })); throw new Error(e.error ?? "Request failed"); }
  return res.json();
}

// ── Seat grid for a section ────────────────────────────────────────────────
function SeatGrid({
  sectionKey, rows, seatsPerRow, taken, myBookings, onSelect, selected,
}: {
  sectionKey: string; rows: number; seatsPerRow: number;
  taken: TakenSeat[]; myBookings: Booking[];
  onSelect: (row: string, seat: number) => void;
  selected: { row: string; seat: number } | null;
}) {
  const takenSet = new Set(taken.filter(t => t.section === sectionKey).map(t => `${t.rowLabel}-${t.seatNumber}`));
  const mySet = new Set(myBookings.filter(b => b.section === sectionKey).map(b => `${b.rowLabel}-${b.seatNumber}`));

  return (
    <div className="space-y-1.5">
      {/* Stage indicator */}
      <div className="text-center mb-3">
        <div className="inline-block bg-primary/10 border border-primary/20 text-primary text-xs font-mono px-8 py-1 rounded-sm tracking-widest">
          ⚽ PITCH
        </div>
      </div>
      {Array.from({ length: rows }, (_, ri) => {
        const rowLabel = String(ri + 1);
        return (
          <div key={rowLabel} className="flex items-center gap-1.5">
            <span className="text-[10px] text-muted-foreground/50 font-mono w-4 text-right shrink-0">{rowLabel}</span>
            <div className="flex gap-1 flex-wrap">
              {Array.from({ length: seatsPerRow }, (_, si) => {
                const seatNum = si + 1;
                const key = `${rowLabel}-${seatNum}`;
                const isMine = mySet.has(key);
                const isTaken = takenSet.has(key) && !isMine;
                const isSelected = selected?.row === rowLabel && selected?.seat === seatNum;
                return (
                  <button
                    key={key}
                    disabled={isTaken}
                    onClick={() => !isMine && onSelect(rowLabel, seatNum)}
                    title={isMine ? "Your seat" : isTaken ? "Taken" : `Row ${rowLabel}, Seat ${seatNum}`}
                    className={cn(
                      "w-5 h-4 rounded-sm text-[8px] font-bold transition-all border",
                      isMine && "bg-emerald-500/30 border-emerald-500/50 text-emerald-400 cursor-default",
                      isTaken && "bg-muted/30 border-muted/20 text-muted-foreground/20 cursor-not-allowed",
                      isSelected && !isMine && !isTaken && "bg-primary border-primary text-primary-foreground scale-110",
                      !isMine && !isTaken && !isSelected && "bg-secondary/30 border-border hover:bg-primary/30 hover:border-primary/50 hover:scale-110 cursor-pointer",
                    )}
                  />
                );
              })}
            </div>
            <span className="text-[10px] text-muted-foreground/50 font-mono w-4 shrink-0">{rowLabel}</span>
          </div>
        );
      })}
      {/* Legend */}
      <div className="flex gap-3 pt-2 justify-center flex-wrap">
        {[
          { cls: "bg-secondary/30 border-border", label: "Available" },
          { cls: "bg-primary border-primary", label: "Selected" },
          { cls: "bg-emerald-500/30 border-emerald-500/50", label: "Yours" },
          { cls: "bg-muted/30 border-muted/20", label: "Taken" },
        ].map(({ cls, label }) => (
          <div key={label} className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <div className={cn("w-3.5 h-3 rounded-sm border", cls)} />
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────
export function Booking() {
  const { user } = useUser();
  const qc = useQueryClient();
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [selected, setSelected] = useState<{ row: string; seat: number } | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  const { data: taken = [], isLoading: loadingTaken } = useQuery<TakenSeat[]>({
    queryKey: ["taken-seats"],
    queryFn: () => apiFetch("/bookings/taken"),
    refetchInterval: 15000,
  });

  const { data: myBookings = [], isLoading: loadingMy } = useQuery<Booking[]>({
    queryKey: ["my-bookings"],
    queryFn: () => apiFetch("/bookings"),
  });

  const bookMutation = useMutation({
    mutationFn: (data: { section: string; rowLabel: string; seatNumber: number }) =>
      apiFetch("/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["taken-seats"] });
      qc.invalidateQueries({ queryKey: ["my-bookings"] });
      setSelected(null);
      showToast("success", "Seat booked successfully! Your ticket is confirmed.");
    },
    onError: (e: Error) => showToast("error", e.message),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/bookings/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["taken-seats"] });
      qc.invalidateQueries({ queryKey: ["my-bookings"] });
      showToast("success", "Booking cancelled.");
    },
    onError: (e: Error) => showToast("error", e.message),
  });

  const handleBook = () => {
    if (!activeSection || !selected) return;
    bookMutation.mutate({ section: activeSection, rowLabel: selected.row, seatNumber: selected.seat });
  };

  const sectionInfo = activeSection ? SECTIONS[activeSection] : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-white mb-1">Seat Booking</h1>
        <p className="text-muted-foreground">FIFA World Cup 2026 Final · Vanguard Stadium</p>
      </div>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={cn(
              "fixed top-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-5 py-3 rounded-xl border shadow-xl text-sm font-medium",
              toast.type === "success"
                ? "bg-emerald-950 border-emerald-500/40 text-emerald-300"
                : "bg-red-950 border-red-500/40 text-red-300"
            )}
          >
            {toast.type === "success" ? <CheckCircle2 size={17} /> : <AlertTriangle size={17} />}
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left: section selector + seat grid */}
        <div className="lg:col-span-2 space-y-5">
          {/* Section cards */}
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {Object.entries(SECTIONS).map(([key, info]) => (
              <button
                key={key}
                onClick={() => { setActiveSection(key); setSelected(null); }}
                className={cn(
                  "text-left p-4 rounded-xl border transition-all",
                  activeSection === key
                    ? "bg-card border-primary shadow-[0_0_20px_rgba(0,184,255,0.12)]"
                    : "bg-card/60 border-border hover:border-border/80 hover:bg-card"
                )}
              >
                <div className="flex items-start justify-between mb-1">
                  <span className={cn("text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border", info.color)}>
                    {key}
                  </span>
                  {activeSection === key && <ChevronRight size={14} className="text-primary mt-0.5" />}
                </div>
                <p className="font-semibold text-white text-sm mt-2">{info.label}</p>
                <p className="text-muted-foreground text-xs mt-0.5">{info.description}</p>
                <p className={cn("text-xs font-bold mt-2", info.color.split(" ")[2])}>
                  {info.priceLabel} · {info.rows * info.seatsPerRow} seats
                </p>
              </button>
            ))}
          </div>

          {/* Seat map */}
          <AnimatePresence mode="wait">
            {activeSection && sectionInfo ? (
              <motion.div
                key={activeSection}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-card border border-border rounded-2xl p-6"
              >
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h3 className="font-semibold text-white">{sectionInfo.label}</h3>
                    <p className="text-muted-foreground text-xs mt-0.5">
                      {taken.filter(t => t.section === activeSection).length} taken ·{" "}
                      {sectionInfo.rows * sectionInfo.seatsPerRow - taken.filter(t => t.section === activeSection).length} available
                    </p>
                  </div>
                  {selected && (
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Selected</p>
                      <p className="text-primary font-mono font-bold text-sm">
                        {activeSection}-R{selected.row} S{selected.seat}
                      </p>
                    </div>
                  )}
                </div>

                {loadingTaken ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 size={24} className="animate-spin text-primary" />
                  </div>
                ) : (
                  <SeatGrid
                    sectionKey={activeSection}
                    rows={sectionInfo.rows}
                    seatsPerRow={sectionInfo.seatsPerRow}
                    taken={taken}
                    myBookings={myBookings}
                    onSelect={(row, seat) => setSelected({ row, seat })}
                    selected={selected}
                  />
                )}

                {/* Confirm booking */}
                {selected && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-6 pt-5 border-t border-border flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-white font-semibold">{sectionInfo.label}</p>
                      <p className="text-muted-foreground text-sm font-mono">
                        Row {selected.row} · Seat {selected.seat} · WC2026 Final
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelected(null)}
                        className="text-muted-foreground"
                      >
                        Clear
                      </Button>
                      <Button
                        size="sm"
                        onClick={handleBook}
                        disabled={bookMutation.isPending}
                        className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold"
                      >
                        {bookMutation.isPending ? (
                          <><Loader2 size={14} className="animate-spin mr-1" /> Booking…</>
                        ) : (
                          <><Ticket size={14} className="mr-1" /> Confirm Booking</>
                        )}
                      </Button>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-card/40 border border-dashed border-border rounded-2xl p-12 flex flex-col items-center justify-center text-center"
              >
                <Trophy size={32} className="text-muted-foreground/30 mb-3" />
                <p className="text-muted-foreground text-sm">Select a section above to view the seat map</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right: my bookings */}
        <div className="space-y-4">
          <div className="bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold text-white mb-1 flex items-center gap-2">
              <Ticket size={17} className="text-primary" />
              My Tickets
            </h3>
            <p className="text-muted-foreground text-xs mb-4">WC2026 Final · {myBookings.length} confirmed</p>

            {loadingMy ? (
              <div className="space-y-2">
                {[1, 2].map(i => <div key={i} className="h-14 rounded-xl bg-secondary/30 animate-pulse" />)}
              </div>
            ) : myBookings.length === 0 ? (
              <div className="py-8 flex flex-col items-center text-center">
                <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary/40 mb-3">
                  <Ticket size={20} />
                </div>
                <p className="text-muted-foreground text-sm">No tickets yet</p>
                <p className="text-muted-foreground/60 text-xs mt-1">Select a seat to book your spot</p>
              </div>
            ) : (
              <div className="space-y-2">
                {myBookings.map(b => (
                  <motion.div
                    key={b.id}
                    layout
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="bg-background border border-border rounded-xl p-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={cn(
                          "text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border",
                          SECTIONS[b.section]?.color ?? "bg-secondary border-border text-foreground"
                        )}>
                          {b.section}
                        </span>
                        <p className="text-white text-sm font-semibold font-mono">
                          R{b.rowLabel} S{b.seatNumber}
                        </p>
                      </div>
                      <p className="text-muted-foreground text-xs mt-0.5">{SECTIONS[b.section]?.label ?? b.section}</p>
                    </div>
                    <button
                      onClick={() => cancelMutation.mutate(b.id)}
                      disabled={cancelMutation.isPending}
                      className="text-muted-foreground hover:text-destructive transition-colors shrink-0"
                      title="Cancel booking"
                    >
                      {cancelMutation.isPending ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <XCircle size={17} />
                      )}
                    </button>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* Match info card */}
          <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
            <h3 className="font-semibold text-white text-sm flex items-center gap-2">
              <Star size={15} className="text-amber-400" />
              Match Info
            </h3>
            {[
              { label: "Event", value: "FIFA World Cup 2026™ Final" },
              { label: "Venue", value: "Vanguard Stadium, LA" },
              { label: "Date", value: "July 19, 2026 · 18:00 PT" },
              { label: "Capacity", value: "80,000 seats" },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between text-sm">
                <span className="text-muted-foreground">{label}</span>
                <span className="text-white font-medium text-right">{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
