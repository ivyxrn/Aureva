import * as React from "react";
import type { Session, User } from "@supabase/supabase-js";
import { formatAuthError } from "@/lib/authDisplay";
import type { SelectedLocation } from "@/lib/location";
import {
  isSupabaseConfigured,
  supabase,
  supabaseConfigError,
} from "@/lib/supabase";

interface AuthResult {
  error: string | null;
  needsVerification?: boolean;
}

export interface SignUpProfileMetadata {
  gender?: string;
  city?: string;
  location?: SelectedLocation;
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isConfigured: boolean;
  configError: string | null;
  isPasswordRecovery: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (
    fullName: string,
    email: string,
    password: string,
    profile?: SignUpProfileMetadata,
  ) => Promise<AuthResult>;
  signOut: () => Promise<AuthResult>;
  resetPassword: (email: string) => Promise<AuthResult>;
  updatePassword: (newPassword: string) => Promise<AuthResult>;
  clearPasswordRecovery: () => void;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<Session | null>(null);
  const [loading, setLoading] = React.useState<boolean>(isSupabaseConfigured);
  const [isPasswordRecovery, setIsPasswordRecovery] = React.useState(false);

  React.useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (!error) {
          setSession(data.session ?? null);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, nextSession) => {
        setSession(nextSession ?? null);
        setLoading(false);
        if (event === "PASSWORD_RECOVERY") {
          setIsPasswordRecovery(true);
        } else if (event === "SIGNED_OUT") {
          setIsPasswordRecovery(false);
        }
      },
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const signIn = React.useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      if (!supabase) {
        return {
          error:
            supabaseConfigError ??
            "Authentication service is not configured yet.",
        };
      }

      try {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        return { error: error ? formatAuthError(error.message) : null };
      } catch (err) {
        return {
          error: formatAuthError(
            err instanceof Error ? err.message : "Unable to sign in right now.",
          ),
        };
      }
    },
    [],
  );

  const signUp = React.useCallback(
    async (
      fullName: string,
      email: string,
      password: string,
      profile?: SignUpProfileMetadata,
    ): Promise<AuthResult> => {
      if (!supabase) {
        return {
          error:
            supabaseConfigError ??
            "Authentication service is not configured yet.",
        };
      }

      try {
        const emailRedirectTo =
          typeof window !== "undefined"
            ? `${window.location.origin}/dashboard`
            : undefined;

        const metadata: Record<string, unknown> = {
          full_name: fullName.trim(),
        };
        if (profile?.location) {
          metadata.location = profile.location;
          metadata.city = profile.location.city;
        } else if (profile?.city?.trim()) {
          metadata.city = profile.city.trim();
        }
        const trimmedGender = profile?.gender?.trim();
        if (trimmedGender) {
          metadata.gender = trimmedGender;
        }

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo,
            data: metadata,
          },
        });

        if (error) {
          return { error: formatAuthError(error.message) };
        }

        // Handle Supabase's obfuscated duplicate-email response cleanly when
        // email confirmations are enabled (identities array is empty).
        if (
          data.user &&
          Array.isArray(data.user.identities) &&
          data.user.identities.length === 0
        ) {
          return {
            error:
              "An account with this email already exists. Try logging in instead.",
          };
        }

        const needsVerification = Boolean(data.user && !data.session);
        return { error: null, needsVerification };
      } catch (err) {
        return {
          error: formatAuthError(
            err instanceof Error
              ? err.message
              : "Unable to create account right now.",
          ),
        };
      }
    },
    [],
  );

  const signOut = React.useCallback(async (): Promise<AuthResult> => {
    if (!supabase) {
      setSession(null);
      setIsPasswordRecovery(false);
      return { error: null };
    }
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        return { error: formatAuthError(error.message) };
      }
      setSession(null);
      setIsPasswordRecovery(false);
      return { error: null };
    } catch (err) {
      return {
        error: formatAuthError(
          err instanceof Error ? err.message : "Unable to sign out right now.",
        ),
      };
    }
  }, []);

  const resetPassword = React.useCallback(
    async (email: string): Promise<AuthResult> => {
      if (!supabase) {
        return {
          error:
            supabaseConfigError ??
            "Authentication service is not configured yet.",
        };
      }

      try {
        const redirectTo =
          typeof window !== "undefined"
            ? `${window.location.origin}/reset-password`
            : undefined;

        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo,
        });
        return { error: error ? formatAuthError(error.message) : null };
      } catch (err) {
        return {
          error: formatAuthError(
            err instanceof Error
              ? err.message
              : "Unable to send reset email right now.",
          ),
        };
      }
    },
    [],
  );

  const updatePassword = React.useCallback(
    async (newPassword: string): Promise<AuthResult> => {
      if (!supabase) {
        return {
          error:
            supabaseConfigError ??
            "Authentication service is not configured yet.",
        };
      }

      try {
        const { error } = await supabase.auth.updateUser({
          password: newPassword,
        });
        if (!error) {
          setIsPasswordRecovery(false);
        }
        return { error: error ? formatAuthError(error.message) : null };
      } catch (err) {
        return {
          error: formatAuthError(
            err instanceof Error
              ? err.message
              : "Unable to update password right now.",
          ),
        };
      }
    },
    [],
  );

  const clearPasswordRecovery = React.useCallback(() => {
    setIsPasswordRecovery(false);
  }, []);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      session,
      loading,
      isConfigured: isSupabaseConfigured,
      configError: supabaseConfigError,
      isPasswordRecovery,
      signIn,
      signUp,
      signOut,
      resetPassword,
      updatePassword,
      clearPasswordRecovery,
    }),
    [
      session,
      loading,
      isPasswordRecovery,
      signIn,
      signUp,
      signOut,
      resetPassword,
      updatePassword,
      clearPasswordRecovery,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
