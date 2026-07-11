import { Link, useLocation } from "wouter";
import { useClerk, useUser } from "@clerk/react";
import {
  Trophy,
  Map,
  Activity,
  AlertTriangle,
  Bot,
  LayoutDashboard,
  LogOut,
  MapPin,
  Ticket,
  User as UserIcon,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

interface ShellProps {
  children: React.ReactNode;
  role: "fan" | "staff";
}

export function Shell({ children, role }: ShellProps) {
  const [location] = useLocation();
  const { signOut } = useClerk();
  const { user } = useUser();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

  const fanLinks = [
    { href: "/fan", label: "Experience Hub", icon: Trophy },
    { href: "/fan/wayfinding", label: "Wayfinding", icon: MapPin },
    { href: "/fan/booking", label: "Seat Booking", icon: Ticket },
  ];

  const staffLinks = [
    { href: "/staff", label: "Command Center", icon: LayoutDashboard },
    { href: "/staff/incidents", label: "Incidents", icon: AlertTriangle },
    { href: "/staff/allocator", label: "AI Allocator", icon: Bot },
    { href: "/staff/telemetry", label: "Telemetry", icon: Activity },
  ];

  const links = role === "fan" ? fanLinks : staffLinks;
  const displayName = user?.firstName ?? user?.username ?? user?.emailAddresses?.[0]?.emailAddress?.split("@")[0] ?? "User";
  const initials = displayName.slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background text-foreground">
      {/* Sidebar Desktop / Topbar Mobile */}
      <aside className="w-full md:w-64 bg-card border-b md:border-b-0 md:border-r border-border shrink-0 flex flex-col">
        <div className="h-16 md:h-20 flex items-center px-6 border-b border-border shrink-0">
          <Link href="/" className="flex items-center gap-3 text-primary hover:opacity-80 transition-opacity">
            <div className="bg-primary/10 p-2 rounded-lg text-primary">
              <Trophy size={20} />
            </div>
            <span className="font-bold tracking-wider uppercase text-sm">Vanguard 26</span>
          </Link>
        </div>

        {/* Role badge */}
        <div className="px-5 pt-4 pb-2">
          <span className={cn(
            "text-[10px] font-bold uppercase tracking-[0.15em] px-2.5 py-1 rounded-full border",
            role === "fan"
              ? "text-primary border-primary/30 bg-primary/10"
              : "text-amber-400 border-amber-400/30 bg-amber-400/10"
          )}>
            {role === "fan" ? "Fan Terminal" : "Staff Command"}
          </span>
        </div>

        <div className="flex-1 py-3 px-4 flex flex-row md:flex-col gap-1 overflow-x-auto md:overflow-visible">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = location === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium whitespace-nowrap",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-[0_0_15px_rgba(0,184,255,0.2)]"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <Icon size={18} />
                {link.label}
              </Link>
            );
          })}
        </div>

        {/* User section */}
        <div className="p-4 border-t border-border shrink-0 space-y-1">
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-muted-foreground hover:bg-secondary hover:text-foreground transition-all"
            >
              <div className="w-7 h-7 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-primary text-xs font-bold shrink-0">
                {initials}
              </div>
              <span className="text-sm font-medium truncate flex-1 text-left">{displayName}</span>
              <ChevronDown size={14} className={cn("transition-transform shrink-0", showUserMenu && "rotate-180")} />
            </button>
            {showUserMenu && (
              <div className="absolute bottom-full left-0 right-0 mb-1 bg-card border border-border rounded-xl overflow-hidden shadow-xl z-50">
                <button
                  onClick={() => signOut({ redirectUrl: basePath || "/" })}
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all"
                >
                  <LogOut size={16} />
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto bg-background/50 relative">
        <div className="absolute inset-0 z-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
        <div className="relative z-10 p-4 md:p-8 max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
