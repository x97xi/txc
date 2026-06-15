import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

/**
 * Forces users with restorePending=true (just unblocked) to land on /restore
 * before they can access dashboard or other protected routes.
 */
const RestoreGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, userData } = useAuth();
  const loc = useLocation();
  const pending = !!(userData as any)?.restorePending;

  if (!user || !pending) return <>{children}</>;
  if (loc.pathname === "/restore") return <>{children}</>;
  return <Navigate to="/restore" replace />;
};

export default RestoreGate;
