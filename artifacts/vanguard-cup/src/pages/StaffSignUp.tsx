import { useState } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Shield, Mail, Lock, User, KeyRound, ArrowRight, CheckCircle, AlertCircle, ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export function StaffSignUp() {
  const [form, setForm] = useState({
    email: "",
    password: "",
    firstName: "",
    accessCode: "",
  });
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setError("");

    try {
      const res = await fetch(`${basePath}/api/users/staff-signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || "Failed to create staff account");
      }

      setStatus("success");
    } catch (err: any) {
      setStatus("error");
      setError(err.message || "Something went wrong. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Ambient glow */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-amber-400/5 rounded-full blur-[140px]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808008_1px,transparent_1px),linear-gradient(to_bottom,#80808008_1px,transparent_1px)] bg-[size:32px_32px]" />
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-4 py-12">
        <Link href="/">
          <button className="absolute top-6 left-6 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ChevronLeft size={16} />
            Back to home
          </button>
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-amber-400 mx-auto mb-4">
              <Shield size={28} />
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">Command Center</h1>
            <p className="text-muted-foreground">Create your staff credentials for stadium operations.</p>
          </div>

          <div className="bg-card border border-border rounded-2xl p-6 md:p-8 shadow-[0_0_40px_rgba(0,0,0,0.2)]">
            {status === "success" ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-4"
              >
                <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mx-auto mb-4">
                  <CheckCircle size={28} />
                </div>
                <h2 className="text-xl font-bold text-white mb-2">Account created</h2>
                <p className="text-muted-foreground text-sm mb-6">
                  Your staff ID is ready. Sign in with the email and password you just created.
                </p>
                <Link href="/sign-in">
                  <button className="w-full flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-400/90 text-black font-bold py-3 rounded-xl transition-all">
                    Sign in to Command Center <ArrowRight size={16} />
                  </button>
                </Link>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Full name</label>
                  <div className="relative">
                    <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="text"
                      value={form.firstName}
                      onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                      placeholder="Operations Manager"
                      className="w-full bg-background border border-border rounded-xl pl-10 pr-4 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400/60 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Email address</label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="you@vanguard26.com"
                      className="w-full bg-background border border-border rounded-xl pl-10 pr-4 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400/60 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="••••••••"
                      className="w-full bg-background border border-border rounded-xl pl-10 pr-4 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400/60 transition-all"
                    />
                  </div>
                  <p className="text-[10px] text-muted-foreground/60 mt-1.5">At least 8 characters.</p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Staff access code</label>
                  <div className="relative">
                    <KeyRound size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="text"
                      value={form.accessCode}
                      onChange={(e) => setForm({ ...form, accessCode: e.target.value })}
                      placeholder={import.meta.env.VITE_STAFF_SIGNUP_REQUIRED === "true" ? "Required" : "Optional"}
                      className="w-full bg-background border border-border rounded-xl pl-10 pr-4 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400/60 transition-all"
                    />
                  </div>
                  <p className="text-[10px] text-muted-foreground/60 mt-1.5">
                    Leave blank if your instance does not require an access code.
                  </p>
                </div>

                {error && (
                  <div className="flex items-start gap-2 text-destructive bg-destructive/10 border border-destructive/20 rounded-xl px-4 py-3 text-sm">
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={status === "loading"}
                  className={cn(
                    "w-full flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-400/90 text-black font-bold py-3 rounded-xl transition-all",
                    status === "loading" && "opacity-70 cursor-wait"
                  )}
                >
                  {status === "loading" ? (
                    <>
                      <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                      Creating staff account…
                    </>
                  ) : (
                    <>
                      Create staff account <ArrowRight size={16} />
                    </>
                  )}
                </button>

                <p className="text-center text-xs text-muted-foreground mt-4">
                  Already have credentials?{" "}
                  <Link href="/sign-in">
                    <span className="text-amber-400 hover:text-amber-300 cursor-pointer transition-colors">Sign in</span>
                  </Link>
                </p>
              </form>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
