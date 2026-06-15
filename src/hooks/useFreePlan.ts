import { useAuth } from "@/contexts/AuthContext";

/**
 * Returns true if the current user is on the Free Trial plan.
 * Free users have fixed restrictions: viewLimit=5, expiry=24h, no edits.
 */
export function useFreePlan(): boolean {
  const { userData } = useAuth();
  if (!userData) return false;
  const plan = (userData.planName || "").toLowerCase();
  return plan === "" || plan === "free trial" || plan === "free" || plan === "no trial";
}

/**
 * Returns true if the current user is on the Elite plan.
 * Elite users get exclusive features like "Never View Limit".
 */
export function useElitePlan(): boolean {
  const { userData } = useAuth();
  if (!userData) return false;
  return (userData.planName || "").toLowerCase() === "elite";
}
