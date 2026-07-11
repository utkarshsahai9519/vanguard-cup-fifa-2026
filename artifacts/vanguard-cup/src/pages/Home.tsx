import { Link } from "wouter";
import { useUser } from "@clerk/react";
import { motion } from "framer-motion";
import { Trophy, Shield, Zap, Globe, Lock, ChevronRight, LogIn } from "lucide-react";

export function Home() {
  const { isSignedIn, user, isLoaded } = useUser();
  const role = (user?.publicMetadata as Record<string, unknown>)?.role as string | undefined;
  const isStaff = role === "staff" || role === "admin";

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Ambient glow */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-primary/5 rounded-full blur-[120px]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808008_1px,transparent_1px),linear-gradient(to_bottom,#80808008_1px,transparent_1px)] bg-[size:32px_32px]" />
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-4 py-16">
        {/* Top auth bar */}
        {isLoaded && (
          <div className="absolute top-6 right-6">
            {isSignedIn ? (
              <div className="flex items-center gap-3 text-sm text-muted-foreground bg-card border border-border rounded-xl px-4 py-2">
                <div className="w-5 h-5 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-primary text-[10px] font-bold">
                  {(user?.firstName ?? user?.emailAddresses?.[0]?.emailAddress ?? "U").slice(0, 1).toUpperCase()}
                </div>
                <span className="font-medium text-foreground">
                  {user?.firstName ?? user?.emailAddresses?.[0]?.emailAddress?.split("@")[0]}
                </span>
              </div>
            ) : (
              <Link href="/sign-in">
                <button className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground bg-card border border-border rounded-xl px-4 py-2 hover:border-primary/30 transition-all">
                  <LogIn size={15} />
                  Sign In
                </button>
              </Link>
            )}
          </div>
        )}

        {/* Status pill */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 text-xs font-mono font-semibold text-primary bg-primary/10 border border-primary/20 rounded-full px-4 py-1.5 mb-8 uppercase tracking-widest"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
          Live System Active · FIFA World Cup 2026
        </motion.div>

        {/* Logo */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-5xl md:text-7xl font-extrabold tracking-tight mb-3 text-center"
        >
          <span className="text-white">VANGUARD</span>{" "}
          <span className="text-primary">2026</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-muted-foreground text-lg mb-12 text-center max-w-lg"
        >
          Smart Stadium Operations &amp; Fan Experience Hub.{" "}
          {isSignedIn ? "Select your terminal." : "Sign in to access your terminal."}
        </motion.p>

        {/* Cards */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="grid sm:grid-cols-2 gap-5 w-full max-w-2xl"
        >
          {/* Fan Card */}
          {isSignedIn ? (
            <Link href="/fan">
              <div className="group cursor-pointer bg-card border border-border hover:border-primary/40 rounded-2xl p-6 transition-all hover:shadow-[0_0_30px_rgba(0,184,255,0.1)] hover:-translate-y-0.5">
                <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mb-4 group-hover:scale-105 transition-transform">
                  <Trophy size={26} />
                </div>
                <h2 className="text-xl font-bold text-white mb-1">Fan Experience</h2>
                <p className="text-muted-foreground text-sm mb-4">AI concierge, live stadium navigation, and seat booking.</p>
                <span className="text-primary text-sm font-semibold flex items-center gap-1 group-hover:gap-2 transition-all">
                  Access Terminal <ChevronRight size={16} />
                </span>
              </div>
            </Link>
          ) : (
            <Link href="/sign-in">
              <div className="group cursor-pointer bg-card border border-border hover:border-primary/40 rounded-2xl p-6 transition-all hover:shadow-[0_0_30px_rgba(0,184,255,0.1)] hover:-translate-y-0.5">
                <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mb-4 group-hover:scale-105 transition-transform">
                  <Trophy size={26} />
                </div>
                <h2 className="text-xl font-bold text-white mb-1">Fan Experience</h2>
                <p className="text-muted-foreground text-sm mb-4">AI concierge, live stadium navigation, and seat booking.</p>
                <span className="text-primary text-sm font-semibold flex items-center gap-1 group-hover:gap-2 transition-all">
                  Sign in to access <ChevronRight size={16} />
                </span>
              </div>
            </Link>
          )}

          {/* Staff Card */}
          {isSignedIn && isStaff ? (
            <Link href="/staff">
              <div className="group cursor-pointer bg-card border border-border hover:border-amber-400/40 rounded-2xl p-6 transition-all hover:shadow-[0_0_30px_rgba(251,191,36,0.08)] hover:-translate-y-0.5">
                <div className="w-14 h-14 rounded-2xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-amber-400 mb-4 group-hover:scale-105 transition-transform">
                  <Shield size={26} />
                </div>
                <h2 className="text-xl font-bold text-white mb-1">Command Center</h2>
                <p className="text-muted-foreground text-sm mb-4">Monitor telemetry, manage incidents, and allocate resources.</p>
                <span className="text-amber-400 text-sm font-semibold flex items-center gap-1 group-hover:gap-2 transition-all">
                  Authenticate <ChevronRight size={16} />
                </span>
              </div>
            </Link>
          ) : (
            <Link href="/staff/sign-up">
              <div className="group cursor-pointer bg-card border border-border hover:border-amber-400/40 rounded-2xl p-6 transition-all hover:shadow-[0_0_30px_rgba(251,191,36,0.08)] hover:-translate-y-0.5">
                <div className="w-14 h-14 rounded-2xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-amber-400 mb-4 group-hover:scale-105 transition-transform">
                  <Shield size={26} />
                </div>
                <h2 className="text-xl font-bold text-white mb-1">Command Center</h2>
                <p className="text-muted-foreground text-sm mb-4">Monitor telemetry, manage incidents, and allocate resources.</p>
                <span className="text-amber-400 text-sm font-semibold flex items-center gap-1 group-hover:gap-2 transition-all">
                  Register for staff access <ChevronRight size={16} />
                </span>
              </div>
            </Link>
          )}
        </motion.div>

        {/* Staff demo hint */}
        {!isStaff && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-6 text-xs text-muted-foreground/60 font-mono text-center"
          >
            Command Center demo: create an account at{" "}
            <span className="text-primary/60">/staff/sign-up</span> or sign in with{" "}
            <span className="text-primary/60">staff@vanguard26.com</span> /{" "}
            <span className="text-primary/60">ops@vanguard26.com</span> /{" "}
            <span className="text-primary/60">security@vanguard26.com</span>{" "}
            (password: <span className="text-primary/60">Vanguard2026!</span>)
          </motion.p>
        )}

        {/* Feature pills */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="flex flex-wrap justify-center gap-2 mt-10"
        >
          {["AI Concierge", "Seat Booking", "Live Telemetry", "7 Languages", "Incident AI"].map((f) => (
            <span key={f} className="text-xs text-muted-foreground/70 bg-secondary/30 border border-border/50 rounded-full px-3 py-1">
              {f}
            </span>
          ))}
        </motion.div>
      </div>
    </div>
  );
}
