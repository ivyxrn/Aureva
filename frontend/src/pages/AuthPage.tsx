import * as React from "react";
import { Navigate, useLocation } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
} from "lucide-react";

const GENDER_OPTIONS = [
  "Female",
  "Male",
  "Non-binary",
  "Prefer not to say",
] as const;
import { CityAutocomplete } from "@/components/auth/CityAutocomplete";
import { FashionDoodles } from "@/components/auth/FashionDoodles";
import { TransitionLink, useClipReveal } from "@/components/transition/ClipRevealRouter";
import { useAuth } from "@/context/AuthContext";
import type { SelectedLocation } from "@/lib/location";
import { cn } from "@/lib/utils";

interface AuthPageProps {
  initialMode: "login" | "signup";
}

type AuthViewMode = "login" | "signup" | "forgot";

interface LocationState {
  from?: string;
}

export function AuthPage({ initialMode }: AuthPageProps) {
  const [mode, setMode] = React.useState<AuthViewMode>(initialMode);
  const [fullName, setFullName] = React.useState("");
  const [gender, setGender] = React.useState("");
  const [selectedLocation, setSelectedLocation] =
    React.useState<SelectedLocation | null>(null);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  const {
    user,
    loading,
    isConfigured,
    configError,
    isPasswordRecovery,
    signIn,
    signUp,
    resetPassword,
  } = useAuth();
  const { navigateWithReveal } = useClipReveal();
  const location = useLocation();
  const redirectTarget = React.useMemo(() => {
    const state = location.state as LocationState | null;
    const from = state?.from;
    if (from && from.startsWith("/") && from !== "/login" && from !== "/signup") {
      return from;
    }
    return "/dashboard";
  }, [location.state]);

  React.useEffect(() => {
    setMode(initialMode);
    setError(null);
    setSuccessMessage(null);
    setConfirmPassword("");
    setGender("");
    setSelectedLocation(null);
  }, [initialMode]);

  // If the visitor arrived with a password recovery token, guide them cleanly.
  if (isPasswordRecovery) {
    return <Navigate to="/reset-password" replace />;
  }

  // Redirect authenticated users away from /login and /signup cleanly.
  if (!loading && user && !submitting) {
    return <Navigate to={redirectTarget} replace />;
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const formEl = e.currentTarget;
    const trimmedEmail = email.trim();

    if (!isConfigured) {
      setError(
        configError ??
          "Authentication service is not configured. Please check your environment settings.",
      );
      return;
    }

    if (!trimmedEmail) {
      setError("Please enter your email address.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (mode === "forgot") {
      setSubmitting(true);
      try {
        const result = await resetPassword(trimmedEmail);
        if (result.error) {
          setError(result.error);
        } else {
          setSuccessMessage(
            "Password reset instructions have been sent. Please check your email inbox and spam folder.",
          );
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }
    if (mode === "signup" && fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (mode === "signup" && !selectedLocation) {
      setError("Please search for and select your city from the suggestions.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (mode === "signup" && password !== confirmPassword) {
      setError("Passwords do not match. Please re-enter your password.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "login") {
        const result = await signIn(trimmedEmail, password);
        if (result.error) {
          setError(result.error);
          setSubmitting(false);
        } else {
          navigateWithReveal(redirectTarget, formEl, { direction: "expand" });
        }
      } else {
        const result = await signUp(fullName, trimmedEmail, password, {
          gender: gender || undefined,
          city: selectedLocation!.city,
          location: selectedLocation!,
        });
        if (result.error) {
          setError(result.error);
          setSubmitting(false);
        } else if (result.needsVerification) {
          setSuccessMessage(
            "Account created. Please check your email inbox to confirm your address before signing in.",
          );
          setPassword("");
          setConfirmPassword("");
          setGender("");
          setSelectedLocation(null);
          setSubmitting(false);
        } else {
          navigateWithReveal("/dashboard", formEl, { direction: "expand" });
        }
      }
    } catch {
      setError("Something went wrong while connecting. Please try again.");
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
          {/* Brand Header */}
          <div className="text-center">
            <p className="font-editorial text-2xl font-medium uppercase tracking-[0.28em] text-foreground">
              Aureva
            </p>
            <h1 className="mt-3 font-editorial text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
              {mode === "login"
                ? "Welcome back."
                : mode === "signup"
                  ? "Create your account."
                  : "Reset your password."}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {mode === "login"
                ? "Sign in to continue your personal styling journey."
                : mode === "signup"
                  ? "Join AUREVA and step into intelligent styling."
                  : "Enter your email address and we'll send you a reset link."}
            </p>
          </div>

          {/* Mode Switch Tabs using shared Clip-Reveal Transition */}
          {mode !== "forgot" && (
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
          )}

          {!isConfigured && configError && !error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs leading-relaxed text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <p>{configError}</p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs leading-relaxed text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="mt-5 flex items-start gap-2.5 rounded-2xl border border-foreground/15 bg-white/65 px-4 py-3 text-xs leading-relaxed text-foreground"
            >
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-foreground/80" />
              <p>{successMessage}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            {mode === "signup" && (
              <>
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

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-3.5">
                  <div>
                    <label
                      htmlFor="auth-gender"
                      className="block text-[10.5px] font-medium uppercase tracking-[0.2em] text-foreground/80"
                    >
                      Gender{" "}
                      <span className="font-normal normal-case tracking-normal text-muted-foreground">
                        (optional)
                      </span>
                    </label>
                    <div className="relative mt-1.5">
                      <select
                        id="auth-gender"
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
                        className={cn(
                          "w-full appearance-none rounded-xl border border-foreground/15 bg-white/88 px-4 py-3 pr-10 text-sm outline-none transition-colors focus:border-foreground focus:bg-white",
                          gender ? "text-foreground" : "text-muted-foreground/75",
                        )}
                      >
                        <option value="">Select</option>
                        {GENDER_OPTIONS.map((opt) => (
                          <option key={opt} value={opt} className="text-foreground">
                            {opt}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        aria-hidden="true"
                        className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 stroke-[1.5] text-muted-foreground"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="auth-city"
                      className="block text-[10.5px] font-medium uppercase tracking-[0.2em] text-foreground/80"
                    >
                      City
                    </label>
                    <CityAutocomplete
                      id="auth-city"
                      value={selectedLocation}
                      onChange={setSelectedLocation}
                      placeholder="Search your city"
                      disabled={submitting}
                    />
                  </div>
                </div>
              </>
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

            {mode !== "forgot" && (
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="auth-password"
                    className="block text-[10.5px] font-medium uppercase tracking-[0.2em] text-foreground/80"
                  >
                    Password
                  </label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode("forgot");
                        setError(null);
                        setSuccessMessage(null);
                      }}
                      className="text-[11px] font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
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
            )}

            {mode === "signup" && (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-[10.5px] font-medium uppercase tracking-[0.2em] text-foreground/80"
                >
                  Confirm Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="auth-confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded-xl border border-foreground/15 bg-white/88 px-4 py-3 pr-11 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-foreground focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirmed password"
                        : "Show confirmed password"
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="size-4 stroke-[1.5]" />
                    ) : (
                      <Eye className="size-4 stroke-[1.5]" />
                    )}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !isConfigured}
              className="mt-2 w-full rounded-full bg-foreground py-3.5 text-[11px] font-medium uppercase tracking-[0.24em] text-primary-foreground shadow-[0_10px_28px_rgba(29,25,22,0.18)] outline-none transition-[transform,opacity] duration-300 hover:-translate-y-0.5 hover:opacity-92 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
            >
              {submitting
                ? mode === "forgot"
                  ? "Sending link..."
                  : mode === "login"
                    ? "Signing in..."
                    : "Creating account..."
                : mode === "login"
                  ? "Log In"
                  : mode === "signup"
                    ? "Create Account"
                    : "Send Reset Link"}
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
            ) : mode === "signup" ? (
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
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                  setSuccessMessage(null);
                }}
                className="font-medium text-foreground underline underline-offset-4 transition-opacity hover:opacity-75"
              >
                Back to Log In
              </button>
            )}
          </p>
        </div>
      </div>
    </main>
  );
}
