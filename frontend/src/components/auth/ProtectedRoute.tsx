import * as React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

/**
 * Guards authenticated routes (/dashboard, /wardrobe).
 * Shows a calm warm-ivory loading state while restoring an existing session,
 * and redirects unauthenticated visitors to /login with return-path state.
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-svh w-full flex-col items-center justify-center bg-[#EFE7DB] px-6 text-center text-[#1E1A16]">
        <p className="font-editorial text-2xl font-medium uppercase tracking-[0.28em]">
          Aureva
        </p>
        <div
          aria-hidden="true"
          className="mt-5 h-[2px] w-28 overflow-hidden rounded-full bg-[#1E1A16]/12"
        >
          <div className="h-full w-1/2 animate-pulse rounded-full bg-[#535B3D]" />
        </div>
        <p className="mt-3 text-xs tracking-wide text-[#5E5449]">
          Restoring your studio session...
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname, skipReveal: true }}
      />
    );
  }

  return <>{children}</>;
}
