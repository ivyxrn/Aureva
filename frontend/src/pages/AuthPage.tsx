import * as React from "react";
import { AlertCircle, ArrowLeft, CheckCircle2, Clock, Eye, EyeOff } from "lucide-react";
import { FashionDoodles } from "@/components/auth/FashionDoodles";
import { TransitionLink, useClipReveal } from "@/components/transition/ClipRevealRouter";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

/**
 * Toggle to `true` once backend Supabase authentication is ready to connect.
 * Existing Supabase client & context remain safely isolated and untouched.
 */
const AUTH_BACKEND_ENABLED = false;

interface AuthPageProps {
  initialMode: "login" | "signup";
}

export function AuthPage({ initialMode }: AuthPageProps) {
  const [mode, setMode] = React.useState<"login" | "signup">(initialMode);
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);
  const [infoMessage, setInfoMessage] = React.useState<string | null>(null);

  const { user, signIn, signUp, signOut } = useAuth();
  const { navigateWithReveal } = useClipReveal();

  React.useEffect(() => {
    setMode(initialMode);
    setError(null);
    setSuccessMessage(null);
    setInfoMessage(null);
  }, [initialMode]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setInfoMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Please enter your email address and password.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (mode === "signup" && fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (!AUTH_BACKEND_ENABLED) {
      setInfoMessage("Authentication coming soon.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "login") {
        const result = await signIn(trimmedEmail, password);
        if (result.error) {
          setError(result.error);
        } else {
          navigateWithReveal("/", e.currentTarget, { direction: "collapse" });
        }
      } else {
        const result = await signUp(fullName, trimmedEmail, password);
        if (result.error) {
          setError(result.error);
        } else if (result.needsVerification) {
          setSuccessMessage(
            "Account created. Please check your email inbox to confirm your address before signing in.",
          );
        } else {
          navigateWithReveal("/", e.currentTarget, { direction: "collapse" });
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative flex min-h-svh w-full flex-col overflow-x-clip text-foreground">
      {/* Animated Hand-Drawn Fashion Doodle Sketchbook Background */}
      <FashionDoodles />

      {/* Minimal Top Bar */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-5 sm:px-8 sm:pt-7">
        <TransitionLink
          to="/"
          direction="collapse"
          className="glass-chip group inline-flex items-center gap-2 rounded-full px-4 py-2 text-[11px] font-medium uppercase tracking-[0.2em] text-foreground outline-none transition-colors hover:bg-white/75 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-3.5 stroke-[1.6] transition-transform duration-300 group-hover:-translate-x-0.5" />
          Back to Home
        </TransitionLink>

        <TransitionLink
          to="/"
          direction="collapse"
          className="glass-chip rounded-full px-5 py-2 font-editorial text-lg font-medium uppercase tracking-[0.26em] text-foreground outline-none transition-opacity hover:opacity-75 focus-visible:ring-2 focus-visible:ring-ring"
        >
          Aureva
        </TransitionLink>
      </div>

      {/* Centered Frosted Glass Authentication Panel */}
      <div className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="glass-auth w-full max-w-[440px] rounded-[2rem] p-7 sm:p-10">
          {user ? (
            <div className="text-center">
              <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-muted-foreground">
                Signed In
              </p>
              <h1 className="mt-3 font-editorial text-4xl font-normal tracking-tight text-foreground">
                Welcome back
                {user.user_metadata?.full_name
                  ? `, ${String(user.user_metadata.full_name).split(" ")[0]}`
                  : ""}
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">{user.email}</p>

              <div className="mt-8 flex flex-col gap-3">
                <TransitionLink
                  to="/"
                  direction="collapse"
                  className="w-full rounded-full bg-foreground py-3.5 text-center text-[11px] font-medium uppercase tracking-[0.22em] text-primary-foreground transition-opacity hover:opacity-90"
                >
                  Return to Aureva
                </TransitionLink>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="w-full rounded-full border border-foreground/25 bg-white/40 py-3.5 text-[11px] font-medium uppercase tracking-[0.22em] text-foreground transition-colors hover:border-foreground hover:bg-white/65"
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Brand Header */}
              <div className="text-center">
                <p className="font-editorial text-2xl font-medium uppercase tracking-[0.28em] text-foreground">
                  Aureva
                </p>
                <h1 className="mt-3 font-editorial text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
                  {mode === "login" ? "Welcome back." : "Create your account."}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {mode === "login"
                    ? "Sign in to continue your personal styling journey."
                    : "Join AUREVA and step into intelligent styling."}
                </p>
              </div>

              {/* Mode Switch Tabs using shared Clip-Reveal Transition */}
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="mt-7 grid grid-cols-2 rounded-full border border-white/65 bg-white/55 p-1 backdrop-blur-sm"
              >
                {(["login", "signup"] as const).map((tab) => {
                  const active = mode === tab;
                  return (
                    <TransitionLink
                      key={tab}
                      role="tab"
                      aria-selected={active}
                      direction="expand"
                      to={tab === "login" ? "/login" : "/signup"}
                      className={cn(
                        "rounded-full py-2.5 text-center text-[11px] font-medium uppercase tracking-[0.2em] outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-ring",
                        active
                          ? "bg-foreground text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {tab === "login" ? "Log In" : "Sign Up"}
                    </TransitionLink>
                  );
                })}
              </div>

              {infoMessage && (
                <div
                  role="status"
                  className="mt-5 flex items-center gap-2.5 rounded-2xl border border-foreground/15 bg-white/78 px-4 py-3 text-xs font-medium text-foreground"
                >
                  <Clock className="size-4 shrink-0 text-foreground/75" />
                  <p>{infoMessage}</p>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              {successMessage && (
                <div
                  role="status"
                  className="mt-5 flex items-start gap-2.5 rounded-2xl border border-foreground/15 bg-white/65 px-4 py-3 text-xs text-foreground"
                >
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-foreground/80" />
                  <p>{successMessage}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                {mode === "signup" && (
                  <div>
                    <label
                      htmlFor="auth-fullname"
                      className="block text-[10.5px] font-medium uppercase tracking-[0.2em] text-foreground/80"
                    >
                      Full Name
                    </label>
                    <input
                      id="auth-fullname"
                      type="text"
                      autoComplete="name"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your name"
                      className="mt-1.5 w-full rounded-xl border border-foreground/15 bg-white/88 px-4 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-foreground focus:bg-white"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-[10.5px] font-medium uppercase tracking-[0.2em] text-foreground/80"
                  >
                    Email Address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="mt-1.5 w-full rounded-xl border border-foreground/15 bg-white/88 px-4 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-foreground focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-[10.5px] font-medium uppercase tracking-[0.2em] text-foreground/80"
                  >
                    Password
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={
                        mode === "login" ? "current-password" : "new-password"
                      }
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        mode === "login" ? "Enter password" : "Minimum 6 characters"
                      }
                      className="w-full rounded-xl border border-foreground/15 bg-white/88 px-4 py-3 pr-11 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-foreground focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring"
                    >
                      {showPassword ? (
                        <EyeOff className="size-4 stroke-[1.5]" />
                      ) : (
                        <Eye className="size-4 stroke-[1.5]" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-2 w-full rounded-full bg-foreground py-3.5 text-[11px] font-medium uppercase tracking-[0.24em] text-primary-foreground shadow-[0_10px_28px_rgba(29,25,22,0.18)] outline-none transition-[transform,opacity] duration-300 hover:-translate-y-0.5 hover:opacity-92 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
                >
                  {submitting
                    ? "Please wait..."
                    : mode === "login"
                      ? "Log In"
                      : "Create Account"}
                </button>
              </form>

              <p className="mt-6 text-center text-xs text-muted-foreground">
                {mode === "login" ? (
                  <>
                    New to AUREVA?{" "}
                    <TransitionLink
                      to="/signup"
                      direction="expand"
                      className="font-medium text-foreground underline underline-offset-4 transition-opacity hover:opacity-75"
                    >
                      Sign up
                    </TransitionLink>
                  </>
                ) : (
                  <>
                    Already have an account?{" "}
                    <TransitionLink
                      to="/login"
                      direction="expand"
                      className="font-medium text-foreground underline underline-offset-4 transition-opacity hover:opacity-75"
                    >
                      Log in
                    </TransitionLink>
                  </>
                )}
              </p>

              <div className="mt-5 border-t border-foreground/10 pt-4 text-center">
                <TransitionLink
                  to="/dashboard"
                  direction="expand"
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground transition-colors hover:text-foreground"
                >
                  Preview Showroom Dashboard &rarr;
                </TransitionLink>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
