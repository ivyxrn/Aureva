import * as React from "react";
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { FashionDoodles } from "@/components/auth/FashionDoodles";
import { TransitionLink, useClipReveal } from "@/components/transition/ClipRevealRouter";
import { useAuth } from "@/context/AuthContext";

/**
 * Handles the Supabase password-recovery redirect (/reset-password), reusing
 * the exact same sketchbook background and frosted glass authentication panel.
 */
export function ResetPasswordPage() {
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showNew, setShowNew] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [updated, setUpdated] = React.useState(false);

  const { user, loading, isConfigured, configError, updatePassword, clearPasswordRecovery } =
    useAuth();
  const { navigateWithReveal } = useClipReveal();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formEl = e.currentTarget;

    if (!newPassword || newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match. Please re-enter your new password.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await updatePassword(newPassword);
      if (result.error) {
        setError(result.error);
      } else {
        setUpdated(true);
        window.setTimeout(() => {
          navigateWithReveal("/dashboard", formEl, { direction: "expand" });
        }, 1400);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative flex min-h-svh w-full flex-col overflow-x-clip text-foreground">
      <FashionDoodles />

      <div className="relative z-10 flex items-center justify-between px-4 pt-5 sm:px-8 sm:pt-7">
        <TransitionLink
          to="/login"
          direction="collapse"
          onClick={clearPasswordRecovery}
          className="glass-chip group inline-flex items-center gap-2 rounded-full px-4 py-2 text-[11px] font-medium uppercase tracking-[0.2em] text-foreground outline-none transition-colors hover:bg-white/75 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-3.5 stroke-[1.6] transition-transform duration-300 group-hover:-translate-x-0.5" />
          Back to Log In
        </TransitionLink>

        <TransitionLink
          to="/"
          direction="collapse"
          onClick={clearPasswordRecovery}
          className="glass-chip rounded-full px-5 py-2 font-editorial text-lg font-medium uppercase tracking-[0.26em] text-foreground outline-none transition-opacity hover:opacity-75 focus-visible:ring-2 focus-visible:ring-ring"
        >
          Aureva
        </TransitionLink>
      </div>

      <div className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="glass-auth w-full max-w-[440px] rounded-[2rem] p-7 sm:p-10">
          <div className="text-center">
            <p className="font-editorial text-2xl font-medium uppercase tracking-[0.28em] text-foreground">
              Aureva
            </p>
            <h1 className="mt-3 font-editorial text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
              Set a new password.
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Choose a secure password for your AUREVA account.
            </p>
          </div>

          {!isConfigured && configError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs leading-relaxed text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <p>{configError}</p>
            </div>
          )}

          {loading ? (
            <p className="mt-8 text-center text-xs text-muted-foreground">
              Verifying your reset link...
            </p>
          ) : !user ? (
            <div className="mt-6 text-center">
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-left text-xs leading-relaxed text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <p>
                  This password reset link is invalid or has expired. Please
                  request a fresh link from the Log In page.
                </p>
              </div>
              <TransitionLink
                to="/login"
                direction="collapse"
                className="mt-6 inline-block w-full rounded-full bg-foreground py-3.5 text-center text-[11px] font-medium uppercase tracking-[0.22em] text-primary-foreground transition-opacity hover:opacity-90"
              >
                Return to Log In
              </TransitionLink>
            </div>
          ) : updated ? (
            <div className="mt-6 text-center">
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-2xl border border-foreground/15 bg-white/70 px-4 py-3 text-left text-xs leading-relaxed text-foreground"
              >
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-foreground/80" />
                <p>Password updated. Taking you to your studio dashboard...</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs leading-relaxed text-destructive"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              <div>
                <label
                  htmlFor="reset-password"
                  className="block text-[10.5px] font-medium uppercase tracking-[0.2em] text-foreground/80"
                >
                  New Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="reset-password"
                    type={showNew ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full rounded-xl border border-foreground/15 bg-white/88 px-4 py-3 pr-11 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-foreground focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((prev) => !prev)}
                    aria-label={showNew ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {showNew ? (
                      <EyeOff className="size-4 stroke-[1.5]" />
                    ) : (
                      <Eye className="size-4 stroke-[1.5]" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="reset-confirm-password"
                  className="block text-[10.5px] font-medium uppercase tracking-[0.2em] text-foreground/80"
                >
                  Confirm New Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="reset-confirm-password"
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded-xl border border-foreground/15 bg-white/88 px-4 py-3 pr-11 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-foreground focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    aria-label={
                      showConfirm
                        ? "Hide confirmed password"
                        : "Show confirmed password"
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {showConfirm ? (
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
                {submitting ? "Updating..." : "Update Password"}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
