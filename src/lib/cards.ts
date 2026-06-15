/**
 * SecretGPV Redeem Cards — client API.
 * Talks to the Cloudflare Worker.
 */
import { auth } from "@/lib/firebase";

const WORKER_URL = "https://secretgpv.janikamo465.workers.dev";

export type PlanName = "Free" | "Pro" | "Premium" | "Elite";

export interface RedeemCardDoc {
  cardId: string;
  code: string;
  pin: string;
  plan: PlanName;
  ownerUid: string;
  ownerEmail: string;
  ownerName?: string;
  generatedAt: number;
  expiresAt: number;
  redeemed: boolean;
  redeemedBy?: string | null;
  redeemedAt?: number | null;
  activatedAt?: number | null;
  planExpireAt?: number | null;
}

async function api(path: string, init: RequestInit = {}) {
  const res = await fetch(`${WORKER_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(data?.error || "Request failed");
    err.status = res.status;
    err.payload = data;
    throw err;
  }
  return data;
}

export const redeemCard = (params: {
  code: string;
  pin?: string;
  uid: string;
  selectedPlan: PlanName;
}) => api("/cards/redeem", { method: "POST", body: JSON.stringify(params) });

export const cardStatus = (uid: string) =>
  api(`/cards/status?uid=${encodeURIComponent(uid)}`, { method: "GET" });

/** Admin-only: issue a redeem card. Uses Firebase ID token of an admin user. */
export async function issueCard(params: {
  plan: PlanName;
  ownerUid: string;
  ownerEmail: string;
}): Promise<{
  cardId: string; code: string; pin: string; plan: PlanName;
  generatedAt: number; expiresAt: number;
}> {
  const u = auth.currentUser;
  if (!u) throw new Error("Not signed in");
  const token = await u.getIdToken();
  return api("/cards/issue", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(params),
  });
}
