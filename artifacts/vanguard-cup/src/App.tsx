import { useEffect, useRef } from "react";
import { ClerkProvider, SignIn, SignUp, Show, useClerk, useUser } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { dark } from "@clerk/themes";
import { Switch, Route, useLocation, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Shell } from "@/components/layout/Shell";
import { Home } from "@/pages/Home";
import { FanHub } from "@/pages/fan/FanHub";
import { Wayfinding } from "@/pages/fan/Wayfinding";
import { Booking } from "@/pages/fan/Booking";
import { StaffSignUp } from "@/pages/StaffSignUp";
import { StaffDashboard } from "@/pages/staff/Dashboard";
import { Incidents } from "@/pages/staff/Incidents";
import { Allocator } from "@/pages/staff/Allocator";
import { Telemetry } from "@/pages/staff/Telemetry";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

// ── Clerk canonical config ──────────────────────────────────────────────────
// REQUIRED: resolves key from window.location.hostname so same build serves
// multiple custom domains. Do NOT inline the env var or skip publishableKeyFromHost.
const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

// REQUIRED: empty in dev (Clerk hits FAPI directly), auto-set in prod.
// Do NOT gate on NODE_ENV/PROD — the empty dev value is intentional.
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY");
}

// ── Clerk appearance — Mission Control theme ────────────────────────────────
const clerkAppearance = {
  baseTheme: dark,
  cssLayerName: "clerk" as const,
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
    socialButtonsPlacement: "bottom" as const,
    socialButtonsVariant: "iconButton" as const,
  },
  variables: {
    colorPrimary: "hsl(199 89% 48%)",
    colorForeground: "hsl(210 40% 96%)",
    colorMutedForeground: "hsl(215 20% 55%)",
    colorDanger: "hsl(0 72% 51%)",
    colorBackground: "hsl(222 47% 7%)",
    colorInput: "hsl(222 47% 11%)",
    colorInputForeground: "hsl(210 40% 96%)",
    colorNeutral: "hsl(215 20% 25%)",
    fontFamily: "'Outfit', sans-serif",
    borderRadius: "0.75rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-[hsl(222,47%,10%)] border border-[hsl(215,20%,20%)] rounded-2xl w-[440px] max-w-full overflow-hidden shadow-[0_0_40px_rgba(0,184,255,0.08)]",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-white font-bold",
    headerSubtitle: "text-[hsl(215,20%,55%)]",
    socialButtonsBlockButtonText: "text-white",
    formFieldLabel: "text-[hsl(210,40%,80%)] font-medium",
    footerActionLink: "text-[hsl(199,89%,48%)] hover:text-[hsl(199,89%,60%)]",
    footerActionText: "text-[hsl(215,20%,55%)]",
    dividerText: "text-[hsl(215,20%,45%)]",
    identityPreviewEditButton: "text-[hsl(199,89%,48%)]",
    formFieldSuccessText: "text-emerald-400",
    alertText: "text-white",
    logoBox: "mb-2",
    logoImage: "h-8",
    socialButtonsBlockButton: "border border-[hsl(215,20%,22%)] bg-[hsl(222,47%,13%)] hover:bg-[hsl(222,47%,17%)] text-white transition-colors",
    formButtonPrimary: "bg-[hsl(199,89%,48%)] hover:bg-[hsl(199,89%,40%)] text-[hsl(222,47%,7%)] font-bold transition-colors",
    formFieldInput: "bg-[hsl(222,47%,11%)] border-[hsl(215,20%,22%)] text-white focus:border-[hsl(199,89%,48%)] focus:ring-[hsl(199,89%,48%)]",
    footerAction: "bg-[hsl(222,47%,8%)]",
    dividerLine: "bg-[hsl(215,20%,22%)]",
    alert: "border-[hsl(215,20%,22%)] bg-[hsl(222,47%,13%)]",
    otpCodeFieldInput: "bg-[hsl(222,47%,11%)] border-[hsl(215,20%,22%)] text-white",
    formFieldRow: "",
    main: "",
  },
};

// ── Auth pages ───────────────────────────────────────────────────────────────
function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_hsl(199,89%,48%,0.05)_0%,_transparent_70%)] pointer-events-none" />
      <SignIn
        routing="path"
        path={`${basePath}/sign-in`}
        signUpUrl={`${basePath}/sign-up`}
        fallbackRedirectUrl={`${basePath}/`}
      />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_hsl(199,89%,48%,0.05)_0%,_transparent_70%)] pointer-events-none" />
      <SignUp
        routing="path"
        path={`${basePath}/sign-up`}
        signInUrl={`${basePath}/sign-in`}
        fallbackRedirectUrl={`${basePath}/`}
      />
    </div>
  );
}

// ── Cache invalidator on user switch ────────────────────────────────────────
function ClerkCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    return addListener(({ user }) => {
      const uid = user?.id ?? null;
      if (prevRef.current !== undefined && prevRef.current !== uid) qc.clear();
      prevRef.current = uid;
    });
  }, [addListener, qc]);

  return null;
}

// ── User sync: JIT-provision local user record on sign-in ───────────────────
function UserSync() {
  const { isSignedIn, isLoaded } = useUser();
  const synced = useRef(false);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || synced.current) return;
    synced.current = true;
    fetch(`${basePath}/api/users/sync`, { method: "POST", credentials: "include" }).catch(() => {
      synced.current = false;
    });
  }, [isLoaded, isSignedIn]);

  return null;
}

// ── Staff guard ──────────────────────────────────────────────────────────────
function StaffGuard({ children }: { children: React.ReactNode }) {
  const { user, isLoaded } = useUser();
  if (!isLoaded) return null;
  const role = (user?.publicMetadata as Record<string, unknown>)?.role;
  if (role !== "staff" && role !== "admin") {
    return <Redirect to="/" />;
  }
  return <>{children}</>;
}

// ── Router ───────────────────────────────────────────────────────────────────
function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/sign-in/*?" component={SignInPage} />
      <Route path="/sign-up/*?" component={SignUpPage} />
      <Route path="/staff/sign-up" component={StaffSignUp} />

      {/* Fan routes — require sign-in */}
      <Route path="/fan">
        {() => (
          <Show when="signed-in" fallback={<Redirect to="/sign-in" />}>
            <Shell role="fan"><FanHub /></Shell>
          </Show>
        )}
      </Route>
      <Route path="/fan/wayfinding">
        {() => (
          <Show when="signed-in" fallback={<Redirect to="/sign-in" />}>
            <Shell role="fan"><Wayfinding /></Shell>
          </Show>
        )}
      </Route>
      <Route path="/fan/booking">
        {() => (
          <Show when="signed-in" fallback={<Redirect to="/sign-in" />}>
            <Shell role="fan"><Booking /></Shell>
          </Show>
        )}
      </Route>

      {/* Staff routes — require sign-in AND staff role */}
      <Route path="/staff">
        {() => (
          <Show when="signed-in" fallback={<Redirect to="/sign-in" />}>
            <StaffGuard><Shell role="staff"><StaffDashboard /></Shell></StaffGuard>
          </Show>
        )}
      </Route>
      <Route path="/staff/incidents">
        {() => (
          <Show when="signed-in" fallback={<Redirect to="/sign-in" />}>
            <StaffGuard><Shell role="staff"><Incidents /></Shell></StaffGuard>
          </Show>
        )}
      </Route>
      <Route path="/staff/allocator">
        {() => (
          <Show when="signed-in" fallback={<Redirect to="/sign-in" />}>
            <StaffGuard><Shell role="staff"><Allocator /></Shell></StaffGuard>
          </Show>
        )}
      </Route>
      <Route path="/staff/telemetry">
        {() => (
          <Show when="signed-in" fallback={<Redirect to="/sign-in" />}>
            <StaffGuard><Shell role="staff"><Telemetry /></Shell></StaffGuard>
          </Show>
        )}
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

// ── Provider tree ────────────────────────────────────────────────────────────
function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: { start: { title: "Access Terminal", subtitle: "Sign in to your Vanguard 2026 account" } },
        signUp: { start: { title: "Register Credentials", subtitle: "Create your Vanguard 2026 account" } },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <ClerkCacheInvalidator />
          <UserSync />
          <Router />
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

export default function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}
