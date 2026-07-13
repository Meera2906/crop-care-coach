import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "../lib/auth";

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) return null; // brief flash avoided — auth state resolves fast from localStorage
  if (!user) return <Navigate to="/login" replace />;

  return <>{children}</>;
}
