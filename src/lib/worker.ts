const WORKER_URL = "https://secretgpv.janikamo465.workers.dev";

export async function triggerAdminPush(meta?: { type?: string; title?: string; message?: string }) {
  const body = JSON.stringify({
    type: meta?.type || "generic",
    title: meta?.title || "SecretGPV",
    message: meta?.message || "New activity",
    ts: Date.now(),
  });

  // 1) Best-effort sendBeacon (survives page navigation on mobile Chrome).
  try {
    if (typeof navigator !== "undefined" && "sendBeacon" in navigator) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon(`${WORKER_URL}/trigger-admin-push`, blob);
    }
  } catch {}

  // 2) Parallel fetch with retry for reliability.
  const send = async (attempt: number): Promise<void> => {
    try {
      await fetch(`${WORKER_URL}/trigger-admin-push`, {
        method: "POST",
        mode: "no-cors",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body,
      });
    } catch (e) {
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
        return send(attempt + 1);
      }
      console.warn("Push trigger failed after retries", e);
    }
  };
  send(0);
}

/**
 * Trigger server-side destruction of a vault (Firestore + R2 cleanup).
 * Fire-and-forget; safe to call multiple times.
 */
export async function destroyVault(vaultId: string) {
  try {
    await fetch(`${WORKER_URL}/destroy-vault`, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vaultId }),
    });
  } catch (e) { console.warn("Destroy vault failed", e); }
}

async function workerFetch(path: string, options: RequestInit = {}) {
  try {
    const res = await fetch(`${WORKER_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      throw new Error(data?.error || "Request failed");
    }

    return data;

  } catch (err: any) {
    console.error("Worker API Error:", err);
    throw new Error(err.message || "Network error");
  }
}

// ================= API FUNCTIONS =================

export async function registerUser(data: {
  deviceId: string;
  uid: string;
  inviteCode?: string;
  userAgent?: string;
}) {
  return workerFetch("/register", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function verifyVault(vaultId: string, pin: string) {
  return workerFetch("/verify-vault", {
    method: "POST",
    body: JSON.stringify({ vaultId, pin }),
  });
}

export async function redeemCode(code: string, uid: string) {
  return workerFetch("/redeem", {
    method: "POST",
    body: JSON.stringify({ code, uid }),
  });
}

import { auth } from "@/lib/firebase";

async function authHeader(): Promise<Record<string, string>> {
  const u = auth.currentUser;
  if (!u) throw new Error("Unauthorized: please sign in to upload");
  const token = await u.getIdToken();
  return { Authorization: `Bearer ${token}` };
}

export async function uploadToR2(file: File, fileName: string) {
  try {
    const headers = await authHeader();
    const res = await fetch(`${WORKER_URL}?file=${encodeURIComponent(fileName)}`, {
      method: "PUT",
      headers: { "Content-Type": file.type, ...headers },
      body: await file.arrayBuffer(),
    });
    if (!res.ok) {
      const t = await res.text().catch(() => "");
      throw new Error(t || "Upload failed");
    }
    return true;
  } catch (err: any) {
    console.error("Upload Error:", err);
    throw new Error(err.message || "Upload failed");
  }
}

export async function deleteFromR2(fileName: string) {
  try {
    const headers = await authHeader();
    const res = await fetch(`${WORKER_URL}?file=${encodeURIComponent(fileName)}`, {
      method: "DELETE",
      headers,
    });
    if (!res.ok) throw new Error("Delete failed");
    return true;
  } catch (err: any) {
    console.error("Delete Error:", err);
    throw new Error("Delete failed");
  }
}

export async function createMessage(data: {
  messageId: string;
  message: string;
  pin: string;
  viewLimit: number;
  selfDestruct: boolean;
  expiry: string | null;
  ownerId: string;
}) {
  return workerFetch("/create-message", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function openMessage(messageId: string, pin: string) {
  return workerFetch("/open-message", {
    method: "POST",
    body: JSON.stringify({ messageId, pin }),
  });
}
