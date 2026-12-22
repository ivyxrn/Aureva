import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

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

  const { user, isConfigured, signIn, signUp, signOut } = useAuth();
  const navigate = useNavigate();

  React.useEffect(() => {
    setMode(initialMode);
    setError(null);
    setSuccessMessage(null);
  }, [initialMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Please enter your email address and password.");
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

    setSubmitting(true);
    try {
      if (mode === "login") {
        const result = await signIn(trimmedEmail, password);
        if (result.error) {
          setError(result.error);
        } else {
          navigate("/");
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
          navigate("/");
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="grid min-h-[calc(100svh-5rem)] w-full grid-cols-1 px-4 py-6 text-foreground sm:px-6 lg:grid-cols-2 lg:gap-8 lg:px-10">
      {/* Left: Editorial Wardrobe Photography */}
      <div className="relative hidden overflow-hidden rounded-[2rem] border border-white/60 shadow-[0_24px_60px_rgba(52,40,28,0.1)] lg:block">
        <img
          src="/images/auth-wardrobe.jpg"
          alt="Aureva sunlit dressing room wardrobe"
          className="h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#1A1816]/70 via-[#1A1816]/15 to-transparent"
        />
        <div className="absolute inset-x-0 bottom-0 p-12 text-[#F6F2EB]">
          <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#F6F2EB]/75">
            Aureva Client Account
          </p>
          <p className="mt-3 max-w-md font-editorial text-3xl font-light leading-snug">
            Quiet access to seasonal releases, private fittings, and your saved
            wardrobe edit.
          </p>
        </div>
      </div>

      {/* Right: Authentication Form */}
      <div className="flex flex-col justify-center px-2 py-8 sm:px-8 lg:px-10 xl:px-16">
        <div className="glass-panel mx-auto w-full max-w-md rounded-[2rem] p-8 sm:p-10">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5 stroke-[1.5]" />
            Back to Rail
          </Link>

          {user ? (
            <div className="mt-10 border border-border bg-card p-8">
              <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-muted-foreground">
                Signed In
              </p>
              <h1 className="mt-2 font-editorial text-3xl font-normal tracking-tight">
                Welcome back
                {user.user_metadata?.full_name
                  ? `, ${String(user.user_metadata.full_name).split(" ")[0]}`
                  : ""}
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">{user.email}</p>

              <div className="mt-8 flex flex-col gap-3">
                <Link
                  to="/"
                  className="w-full bg-foreground py-3 text-center text-[11px] font-medium uppercase tracking-[0.22em] text-background transition-opacity hover:opacity-90"
                >
                  Return to Collection
                </Link>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="w-full border border-border py-3 text-[11px] font-medium uppercase tracking-[0.22em] text-foreground transition-colors hover:border-foreground"
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Mode Toggle */}
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="mt-8 flex gap-8 border-b border-border"
              >
                {(["login", "signup"] as const).map((tab) => (
                  <Link
                    key={tab}
                    role="tab"
                    aria-selected={mode === tab}
                    to={tab === "login" ? "/login" : "/signup"}
                    className={cn(
                      "relative pb-3 text-[11px] font-medium uppercase tracking-[0.22em] transition-colors",
                      mode === tab
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {tab === "login" ? "Log In" : "Sign Up"}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute inset-x-0 bottom-[-1px] h-px bg-foreground transition-transform duration-300 origin-left",
                        mode === tab ? "scale-x-100" : "scale-x-0",
                      )}
                    />
                  </Link>
                ))}
              </div>

              <div className="mt-8">
                <h1 className="font-editorial text-4xl font-normal tracking-tight text-foreground">
                  {mode === "login" ? "Sign in to Aureva" : "Create your account"}
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  {mode === "login"
                    ? "Enter your details to access your Aureva profile."
                    : "Join Aureva for early access to the AI Stylist."}
                </p>
              </div>

              {!isConfigured && (
                <div
                  role="status"
                  className="mt-6 flex items-start gap-3 border border-border bg-secondary/50 px-4 py-3 text-xs leading-relaxed text-muted-foreground"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-foreground/70" />
                  <p>
                    Supabase authentication is wired and ready, but{" "}
                    <code className="font-mono text-[11px] text-foreground">
                      VITE_SUPABASE_URL
                    </code>{" "}
                    and{" "}
                    <code className="font-mono text-[11px] text-foreground">
                      VITE_SUPABASE_ANON_KEY
                    </code>{" "}
                    are not set in <code className="font-mono text-[11px] text-foreground">.env</code>.
                    See <code className="font-mono text-[11px] text-foreground">.env.example</code> to connect your project.
                  </p>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 border border-destructive/30 bg-destructive/5 px-4 py-3 text-xs text-destructive"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              {successMessage && (
                <div
                  role="status"
                  className="mt-5 flex items-start gap-2.5 border border-border bg-card px-4 py-3 text-xs text-foreground"
                >
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-foreground/80" />
                  <p>{successMessage}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
                {mode === "signup" && (
                  <div>
                    <label
                      htmlFor="auth-fullname"
                      className="block text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground"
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
                      placeholder="Ananya Sharma"
                      className="mt-2 w-full border border-input bg-card px-3.5 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-foreground"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground"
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
                    className="mt-2 w-full border border-input bg-card px-3.5 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-foreground"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground"
                  >
                    Password
                  </label>
                  <div className="relative mt-2">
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
                      className="w-full border border-input bg-card px-3.5 py-3 pr-10 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-foreground"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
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
                  className="mt-2 w-full bg-foreground py-3.5 text-[11px] font-medium uppercase tracking-[0.24em] text-background outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50"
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
                    New to Aureva?{" "}
                    <Link
                      to="/signup"
                      className="text-foreground underline underline-offset-4 transition-opacity hover:opacity-75"
                    >
                      Create an account
                    </Link>
                  </>
                ) : (
                  <>
                    Already have an account?{" "}
                    <Link
                      to="/login"
                      className="text-foreground underline underline-offset-4 transition-opacity hover:opacity-75"
                    >
                      Log in
                    </Link>
                  </>
                )}
              </p>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
