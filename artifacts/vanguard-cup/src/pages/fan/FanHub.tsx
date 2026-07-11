import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAskConcierge, useListZones } from "@workspace/api-client-react";
import {
  Bot, Send, User as UserIcon, Globe, MapPin, Clock,
  Zap, ThumbsUp, Trophy, Coffee, Accessibility, Camera,
  MessageSquare, ChevronRight, Activity,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

const LANGUAGES = [
  { code: "en", name: "English", flag: "" },
  { code: "es", name: "Español", flag: "🇪🇸" },
  { code: "fr", name: "Français", flag: "🇫🇷" },
  { code: "ar", name: "العربية", flag: "🇸🇦" },
  { code: "pt", name: "Português", flag: "🇧🇷" },
  { code: "de", name: "Deutsch", flag: "🇩🇪" },
  { code: "zh", name: "中文", flag: "🇨🇳" },
];

const QUICK_CHIPS = [
  { icon: Coffee, label: "Nearest food stall?", msg: "Where is the nearest food stall to me?" },
  { icon: Clock, label: "Gate C wait time?", msg: "What is the current wait time at Gate C?" },
  { icon: Accessibility, label: "Accessible seats?", msg: "Where are the accessible seating areas located?" },
  { icon: Camera, label: "Best photo spots?", msg: "What are the best photo spots in the stadium?" },
  { icon: MapPin, label: "Nearest restroom?", msg: "Where is the nearest restroom?" },
  { icon: Trophy, label: "Match start time?", msg: "What time does the match start today?" },
  { icon: Zap, label: "Parking Lot B open?", msg: "Is Parking Lot B currently open?" },
];

const POLL_TEAMS = [
  { id: "brazil", name: "Brazil", flag: "🇧🇷", color: "bg-yellow-500" },
  { id: "france", name: "France", flag: "🇫🇷", color: "bg-blue-500" },
  { id: "spain", name: "Spain", flag: "🇪🇸", color: "bg-red-500" },
  { id: "england", name: "England", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", color: "bg-white" },
];

// ── Countdown timer ──────────────────────────────────────────────────────────
function useCountdown(target: Date) {
  const [diff, setDiff] = useState(() => target.getTime() - Date.now());
  useEffect(() => {
    const id = setInterval(() => setDiff(target.getTime() - Date.now()), 1000);
    return () => clearInterval(id);
  }, [target]);
  const total = Math.max(0, diff);
  const days = Math.floor(total / 86400000);
  const hours = Math.floor((total % 86400000) / 3600000);
  const mins = Math.floor((total % 3600000) / 60000);
  const secs = Math.floor((total % 60000) / 1000);
  return { days, hours, mins, secs };
}

function CountdownUnit({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <motion.span
        key={value}
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        className="font-mono text-2xl md:text-3xl font-bold text-white tabular-nums leading-none"
        style={{ textShadow: "0 0 20px hsl(199 89% 48% / 0.6)" }}
      >
        {String(value).padStart(2, "0")}
      </motion.span>
      <span className="text-[10px] text-muted-foreground uppercase tracking-widest mt-1">{label}</span>
    </div>
  );
}

function MatchCountdown() {
  const target = new Date("2026-07-19T18:00:00-07:00");
  const { days, hours, mins, secs } = useCountdown(target);
  return (
    <div className="bg-card border border-border rounded-2xl px-6 py-4 flex items-center justify-between gap-4 overflow-hidden relative">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_right,_hsl(199,89%,48%,0.04)_0%,_transparent_60%)] pointer-events-none" />
      <div className="flex items-center gap-3 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
          <Trophy size={16} />
        </div>
        <div>
          <p className="text-white font-semibold text-sm leading-tight">WC 2026 Final</p>
          <p className="text-muted-foreground text-xs">Vanguard Stadium · Jul 19</p>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <CountdownUnit value={days} label="Days" />
        <span className="text-primary font-mono text-xl font-bold pb-3">:</span>
        <CountdownUnit value={hours} label="Hrs" />
        <span className="text-primary font-mono text-xl font-bold pb-3">:</span>
        <CountdownUnit value={mins} label="Min" />
        <span className="text-primary font-mono text-xl font-bold pb-3">:</span>
        <CountdownUnit value={secs} label="Sec" />
      </div>
      <div className="shrink-0 hidden sm:flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 px-3 py-1.5 rounded-full">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        Live
      </div>
    </div>
  );
}

// ── Density bar ──────────────────────────────────────────────────────────────
function DensityBar({ score }: { score: number }) {
  const color = score > 80 ? "bg-destructive" : score > 60 ? "bg-amber-400" : "bg-emerald-500";
  return (
    <div className="h-1.5 rounded-full bg-secondary/50 overflow-hidden">
      <motion.div
        className={cn("h-full rounded-full", color)}
        initial={{ width: 0 }}
        animate={{ width: `${score}%` }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      />
    </div>
  );
}

// ── Fan poll ──────────────────────────────────────────────────────────────────
function FanPoll() {
  const [votes, setVotes] = useState<Record<string, number>>(() => {
    try {
      const stored = localStorage.getItem("vc_poll_votes");
      return stored ? JSON.parse(stored) : { brazil: 42, france: 31, spain: 27, england: 18 };
    } catch { return { brazil: 42, france: 31, spain: 27, england: 18 }; }
  });
  const [voted, setVoted] = useState<string | null>(() => localStorage.getItem("vc_poll_voted"));

  const total = Object.values(votes).reduce((a, b) => a + b, 0);

  const handleVote = (id: string) => {
    if (voted) return;
    const next = { ...votes, [id]: (votes[id] ?? 0) + 1 };
    setVotes(next);
    setVoted(id);
    localStorage.setItem("vc_poll_votes", JSON.stringify(next));
    localStorage.setItem("vc_poll_voted", id);
  };

  return (
    <div className="bg-card border border-border rounded-2xl p-4">
      <div className="flex items-center gap-2 mb-3">
        <ThumbsUp size={14} className="text-primary" />
        <h4 className="text-white text-sm font-semibold">Fan Poll</h4>
        <span className="ml-auto text-xs text-muted-foreground font-mono">{total} votes</span>
      </div>
      <p className="text-muted-foreground text-xs mb-3">Who wins the WC 2026 Final?</p>
      <div className="space-y-2">
        {POLL_TEAMS.map((team) => {
          const pct = total > 0 ? Math.round(((votes[team.id] ?? 0) / total) * 100) : 0;
          const isVoted = voted === team.id;
          return (
            <button
              key={team.id}
              onClick={() => handleVote(team.id)}
              disabled={!!voted}
              className={cn(
                "w-full flex items-center gap-2 p-2 rounded-lg border transition-all text-left",
                voted
                  ? isVoted
                    ? "border-primary/40 bg-primary/10"
                    : "border-border/50 bg-background/30 opacity-70"
                  : "border-border bg-background/40 hover:border-primary/40 hover:bg-primary/5 cursor-pointer"
              )}
            >
              <span className="text-base leading-none">{team.flag}</span>
              <span className="text-sm font-medium text-white flex-1">{team.name}</span>
              {voted && (
                <span className={cn("text-xs font-mono font-bold", isVoted ? "text-primary" : "text-muted-foreground")}>
                  {pct}%
                </span>
              )}
            </button>
          );
        })}
      </div>
      {!voted && (
        <p className="text-muted-foreground/50 text-[10px] mt-2 text-center">Tap to cast your vote</p>
      )}
    </div>
  );
}

// ── Render simple markdown (bold + bullets) ───────────────────────────────────
function BotMessage({ content }: { content: string }) {
  const lines = content.split("\n");
  return (
    <div className="text-[15px] leading-relaxed space-y-1">
      {lines.map((line, i) => {
        if (line.startsWith("- ") || line.startsWith("• ")) {
          return (
            <div key={i} className="flex gap-2">
              <span className="text-primary mt-1 shrink-0">·</span>
              <span dangerouslySetInnerHTML={{ __html: line.slice(2).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>") }} />
            </div>
          );
        }
        return (
          <p key={i} dangerouslySetInnerHTML={{ __html: line.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>") }} />
        );
      })}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export function FanHub() {
  const [messages, setMessages] = useState<{ role: "user" | "bot"; content: string; language?: string }[]>([
    { role: "bot", content: "Welcome to Vanguard 2026. I'm your personal AI concierge. Ask me anything about today's match, stadium facilities, or navigation." },
  ]);
  const [input, setInput] = useState("");
  const [lang, setLang] = useState("en");

  const { data: zones, isLoading: isLoadingZones } = useListZones({ query: { refetchInterval: 30000 } });
  const askConcierge = useAskConcierge();
  const chatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages, askConcierge.isPending]);

  const sendMessage = useCallback((text: string) => {
    if (!text.trim() || askConcierge.isPending) return;
    const userMessage = text.trim();
    setInput("");
    const currentLang = lang;
    setMessages((prev) => [...prev, { role: "user", content: userMessage, language: currentLang }]);
    askConcierge.mutate(
      { data: { message: userMessage, language: currentLang, context: "User is in the Fan Hub." } },
      {
        onSuccess: (data) => setMessages((prev) => [...prev, { role: "bot", content: data.reply, language: data.language }]),
        onError: () => setMessages((prev) => [...prev, { role: "bot", content: "I'm having trouble connecting right now. Please try again in a moment." }]),
      },
    );
  }, [lang, askConcierge]);

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); sendMessage(input); };

  const currentLangFlag = LANGUAGES.find((l) => l.code === lang)?.flag ?? "";

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white mb-1">Fan Experience Hub</h1>
        <p className="text-muted-foreground">Your digital companion for match day.</p>
      </div>

      {/* Countdown */}
      <MatchCountdown />

      {/* Main 2-col grid */}
      <div className="grid lg:grid-cols-3 gap-5 min-h-[620px]">
        {/* ── Chat ── */}
        <div className="lg:col-span-2 flex flex-col bg-card border border-border rounded-2xl overflow-hidden shadow-lg">
          {/* Chat header */}
          <div className="p-4 border-b border-border bg-secondary/50 flex justify-between items-center shrink-0">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className={cn(
                  "bg-primary/20 p-2 rounded-lg text-primary transition-all",
                  askConcierge.isPending && "ring-2 ring-primary/40 ring-offset-1 ring-offset-card animate-pulse"
                )}>
                  <Bot size={20} />
                </div>
              </div>
              <div>
                <h2 className="font-semibold text-white text-sm">Vanguard AI Concierge</h2>
                <p className="text-muted-foreground text-xs">{askConcierge.isPending ? "Thinking…" : "Online · 7 languages"}</p>
              </div>
            </div>
            {/* Language selector */}
            <div className="flex items-center gap-2 text-sm bg-background border border-border rounded-lg px-3 py-1.5">
              <Globe size={14} className="text-muted-foreground" />
              <select
                className="bg-transparent text-foreground border-none outline-none appearance-none cursor-pointer focus:ring-0 text-sm"
                value={lang}
                onChange={(e) => setLang(e.target.value)}
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.flag ? `${l.flag} ` : ""}{l.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Messages */}
          <div ref={chatRef} className="flex-1 overflow-y-auto p-5 space-y-5 bg-background/20">
            <AnimatePresence initial={false}>
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn("flex gap-3 max-w-[88%]", msg.role === "user" ? "ml-auto flex-row-reverse" : "")}
                >
                  <div className={cn(
                    "w-9 h-9 rounded-full flex items-center justify-center shrink-0 border",
                    msg.role === "user"
                      ? "bg-secondary border-border text-muted-foreground"
                      : "bg-primary/10 border-primary/20 text-primary"
                  )}>
                    {msg.role === "user" ? <UserIcon size={16} /> : <Bot size={16} />}
                  </div>
                  <div className={cn(
                    "px-4 py-3 rounded-2xl",
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground rounded-tr-sm"
                      : "bg-card border border-border text-card-foreground rounded-tl-sm"
                  )}>
                    {msg.role === "user" ? (
                      <div className="flex items-center gap-2">
                        {msg.language && msg.language !== "en" && (
                          <span className="text-sm">{LANGUAGES.find(l => l.code === msg.language)?.flag}</span>
                        )}
                        <p className="text-[15px] leading-relaxed">{msg.content}</p>
                      </div>
                    ) : (
                      <BotMessage content={msg.content} />
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Typing indicator */}
            {askConcierge.isPending && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3 max-w-[88%]">
                <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 border bg-primary/10 border-primary/30 text-primary ring-2 ring-primary/20 animate-pulse">
                  <Bot size={16} />
                </div>
                <div className="px-4 py-3 rounded-2xl rounded-tl-sm bg-card border border-border flex items-center gap-1.5">
                  {[0, 1, 2].map((j) => (
                    <motion.div
                      key={j}
                      className="w-2 h-2 bg-primary rounded-full"
                      animate={{ y: [0, -5, 0] }}
                      transition={{ duration: 0.6, delay: j * 0.15, repeat: Infinity }}
                    />
                  ))}
                </div>
              </motion.div>
            )}
          </div>

          {/* Quick-action chips */}
          <div className="px-4 pt-3 pb-0 shrink-0 border-t border-border/50 bg-secondary/20">
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {QUICK_CHIPS.map((chip, i) => {
                const Icon = chip.icon;
                return (
                  <motion.button
                    key={chip.label}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04 }}
                    onClick={() => sendMessage(chip.msg)}
                    disabled={askConcierge.isPending}
                    className="flex items-center gap-1.5 shrink-0 text-xs text-muted-foreground bg-background border border-border hover:border-primary/40 hover:text-primary hover:bg-primary/5 rounded-full px-3 py-1.5 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Icon size={11} />
                    {chip.label}
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="p-4 bg-secondary/30 shrink-0">
            <div className="relative flex items-center">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about food, gates, facilities…"
                className="w-full bg-background border border-border rounded-xl px-5 py-3.5 pr-14 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all text-sm"
                disabled={askConcierge.isPending}
              />
              <button
                type="submit"
                disabled={!input.trim() || askConcierge.isPending}
                className="absolute right-2 p-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                <Send size={16} />
              </button>
            </div>
          </form>
        </div>

        {/* ── Right column ── */}
        <div className="flex flex-col gap-4">
          {/* Zone pulse cards */}
          <div className="bg-card border border-border rounded-2xl p-4 flex-1 flex flex-col min-h-0">
            <div className="flex items-center gap-2 mb-3 shrink-0">
              <Activity size={15} className="text-primary" />
              <h3 className="font-semibold text-white text-sm">Live Zone Pulse</h3>
              <span className="ml-auto flex items-center gap-1 text-[10px] text-emerald-400 font-mono">
                <span className="w-1 h-1 rounded-full bg-emerald-400 animate-pulse" />
                30s refresh
              </span>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {isLoadingZones
                ? Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl bg-secondary" />)
                : zones?.map((zone) => (
                  <motion.div
                    key={zone.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className={cn(
                      "bg-background border rounded-xl p-3 transition-all",
                      zone.status === "critical"
                        ? "border-destructive/40 shadow-[0_0_12px_rgba(239,68,68,0.08)]"
                        : "border-border"
                    )}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="text-white text-sm font-medium leading-tight">{zone.name}</p>
                        <p className="text-muted-foreground text-xs flex items-center gap-1 mt-0.5">
                          <Clock size={10} /> {zone.waitTimeMins}m wait
                        </p>
                      </div>
                      <span className={cn(
                        "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border shrink-0",
                        zone.status === "normal" && "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
                        zone.status === "busy" && "bg-amber-400/10 text-amber-400 border-amber-400/20",
                        zone.status === "critical" && "bg-destructive/10 text-destructive border-destructive/20",
                        zone.status === "closed" && "bg-muted/20 text-muted-foreground border-border",
                      )}>
                        {zone.status}
                      </span>
                    </div>
                    <DensityBar score={zone.currentDensityScore ?? 0} />
                    <p className="text-[10px] text-muted-foreground/60 font-mono mt-1">
                      {zone.currentDensityScore ?? 0}% density
                    </p>
                  </motion.div>
                ))}
            </div>
          </div>

          {/* Fan poll */}
          <FanPoll />
        </div>
      </div>
    </div>
  );
}
