import * as React from "react";
import type { Session, User } from "@supabase/supabase-js";
import { getMeApi, loginApi, logoutApi, signupApi } from "@/lib/api";
import { formatAuthError } from "@/lib/authDisplay";
import type { SelectedLocation } from "@/lib/location";
import { supabase } from "@/lib/supabase";

const AUTH_STORAGE_KEY = "aureva-auth-session";

interface StoredAuthState {
  accessToken: string;
  user: User;
  session: Session | null;
}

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
  accessToken: string | null;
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

function readStoredAuth(): StoredAuthState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredAuthState>;
    if (
      typeof parsed.accessToken === "string" &&
      parsed.accessToken &&
      parsed.user
    ) {
      return {
        accessToken: parsed.accessToken,
        user: parsed.user,
        session: parsed.session ?? null,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredAuth(state: StoredAuthState | null) {
  if (typeof window === "undefined") return;
  try {
    if (!state) {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } else {
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null>(null);
  const [session, setSession] = React.useState<Session | null>(null);
  const [accessToken, setAccessToken] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = React.useState(false);

  React.useEffect(() => {
    let mounted = true;
    const stored = readStoredAuth();

    if (!stored) {
      setLoading(false);
      return;
    }

    setUser(stored.user);
    setSession(stored.session);
    setAccessToken(stored.accessToken);

    getMeApi(stored.accessToken)
      .then(({ user: freshUser }) => {
        if (!mounted) return;
        setUser(freshUser);
        writeStoredAuth({
          accessToken: stored.accessToken,
          user: freshUser,
          session: stored.session,
        });
      })
      .catch((err) => {
        if (!mounted) return;
        // Clear stored session only when the token is rejected, not on network hiccups
        const message = err instanceof Error ? err.message.toLowerCase() : "";
        if (
          message.includes("invalid") ||
          message.includes("expired") ||
          message.includes("missing") ||
          message.includes("unauthorized")
        ) {
          setUser(null);
          setSession(null);
          setAccessToken(null);
          writeStoredAuth(null);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const signIn = React.useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      try {
        const data = await loginApi({ email, password });
        if (!data.user || !data.accessToken) {
          return { error: "Invalid response from authentication server." };
        }
        setUser(data.user);
        setSession(data.session);
        setAccessToken(data.accessToken);
        writeStoredAuth({
          accessToken: data.accessToken,
          user: data.user,
          session: data.session,
        });
        return { error: null };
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
      try {
        const data = await signupApi({
          fullName: fullName.trim(),
          email,
          password,
          gender: profile?.gender,
          city: profile?.city,
          location: profile?.location,
        });

        if (data.user && data.accessToken) {
          setUser(data.user);
          setSession(data.session);
          setAccessToken(data.accessToken);
          writeStoredAuth({
            accessToken: data.accessToken,
            user: data.user,
            session: data.session,
          });
        }

        return {
          error: null,
          needsVerification: Boolean(data.needsVerification),
        };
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
    try {
      await logoutApi(accessToken);
    } catch {
      // Clear local session even if backend logout fails
    }
    setUser(null);
    setSession(null);
    setAccessToken(null);
    setIsPasswordRecovery(false);
    writeStoredAuth(null);
    return { error: null };
  }, [accessToken]);

  const resetPassword = React.useCallback(
    async (email: string): Promise<AuthResult> => {
      if (!supabase) {
        return {
          error: "Password reset is not available right now.",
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
          error: "Password update is not available right now.",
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
      user,
      session,
      accessToken,
      loading,
      isConfigured: true,
      configError: null,
      isPasswordRecovery,
      signIn,
      signUp,
      signOut,
      resetPassword,
      updatePassword,
      clearPasswordRecovery,
    }),
    [
      user,
      session,
      accessToken,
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
