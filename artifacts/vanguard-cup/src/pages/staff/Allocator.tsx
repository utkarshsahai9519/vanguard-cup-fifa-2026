import { useState, useRef, useEffect } from "react";
import { useAskAllocator } from "@workspace/api-client-react";
import { Bot, Cpu, Zap, ArrowRight, Shield, Target } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";

export function Allocator() {
  const [query, setQuery] = useState("");
  const [hasPrompted, setHasPrompted] = useState(false);
  const askAllocator = useAskAllocator();

  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || askAllocator.isPending) return;
    setHasPrompted(true);
    askAllocator.mutate({ data: { query } });
  };

  const predefinedPrompts = [
    "Reallocate security from Sector A to Sector D due to crowd surge.",
    "Send medical team to North Concourse immediately.",
    "Optimize transit shuttles based on current exit wait times.",
    "Draft a plan to handle the VIP arrival at Gate 1."
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="mb-8 text-center mt-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 text-primary mb-6">
          <Cpu size={32} />
        </div>
        <h1 className="text-4xl font-bold text-white mb-4 tracking-tight">Smart Asset Allocator</h1>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          Tactical AI assistant for operational planning. Ask for resource reallocation, emergency response plans, or crowd control strategies.
        </p>
      </div>

      <div className="bg-card border border-border rounded-2xl p-2 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-primary/50 to-transparent" />
        
        <form onSubmit={handleAsk} className="relative p-6 pb-4">
          <div className="flex gap-4">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="E.g., 'We have a bottleneck at South Gate, allocate extra staff...'"
              className="flex-1 bg-background border border-border rounded-xl px-6 py-4 text-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
            />
            <Button 
              type="submit" 
              className="h-auto px-8 rounded-xl font-bold text-lg gap-2"
              disabled={!query.trim() || askAllocator.isPending}
            >
              <Zap size={20} />
              Execute
            </Button>
          </div>
        </form>

        {!hasPrompted && !askAllocator.isPending && (
          <div className="px-6 pb-6">
            <p className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wider">Suggested Actions</p>
            <div className="grid sm:grid-cols-2 gap-3">
              {predefinedPrompts.map((prompt, i) => (
                <button
                  key={i}
                  onClick={() => setQuery(prompt)}
                  className="text-left px-4 py-3 rounded-lg border border-border bg-background hover:border-primary/50 hover:bg-primary/5 transition-all text-sm text-foreground/80 flex justify-between items-center group"
                >
                  {prompt}
                  <ArrowRight size={14} className="text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence mode="wait">
          {askAllocator.isPending && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="px-6 pb-8"
            >
              <div className="bg-background border border-border rounded-xl p-8 flex flex-col items-center justify-center text-center space-y-4">
                <div className="relative w-16 h-16">
                  <div className="absolute inset-0 rounded-full border-t-2 border-primary animate-spin" />
                  <div className="absolute inset-2 rounded-full border-r-2 border-primary/50 animate-spin [animation-direction:reverse]" />
                  <Bot className="absolute inset-0 m-auto text-primary" size={24} />
                </div>
                <div className="space-y-1">
                  <h3 className="font-bold text-white text-lg">Processing Tactical Request</h3>
                  <p className="text-muted-foreground text-sm font-mono animate-pulse">Running resource simulation models...</p>
                </div>
              </div>
            </motion.div>
          )}

          {askAllocator.isSuccess && askAllocator.data && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="px-6 pb-6 border-t border-border mt-4 pt-6"
            >
              <div className="flex items-start gap-4 mb-6">
                <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                  <Shield size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white mb-1">Execution Plan</h3>
                  <p className="text-muted-foreground text-sm">Generated by Vanguard AI</p>
                </div>
              </div>

              <div className="bg-background border border-border rounded-xl p-6 mb-6">
                <p className="text-[15px] leading-relaxed text-foreground whitespace-pre-wrap">
                  {askAllocator.data.plan}
                </p>
              </div>

              <h4 className="font-semibold text-lg text-white mb-4 flex items-center gap-2">
                <Target size={18} className="text-primary" />
                Action Items
              </h4>
              <div className="grid gap-3">
                {askAllocator.data.recommendations.map((rec, idx) => (
                  <motion.div 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    key={idx} 
                    className="flex items-start gap-3 bg-secondary/30 p-4 rounded-lg border border-border"
                  >
                    <div className="w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center shrink-0 text-xs font-bold font-mono border border-primary/30 mt-0.5">
                      {idx + 1}
                    </div>
                    <p className="text-sm font-medium text-foreground/90 pt-1">{rec}</p>
                  </motion.div>
                ))}
              </div>
              
              <div className="mt-8 flex justify-end gap-3">
                <Button variant="outline" className="font-bold">Discard</Button>
                <Button className="font-bold bg-success hover:bg-success/90 text-success-foreground">Approve & Dispatch Orders</Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
