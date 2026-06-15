// Draft storage helpers for session-freeze + resume during maintenance.
// Stores incomplete vault progress (and last visited URL) in localStorage,
// so users return to exactly where they left off.

const LAST_PATH_KEY = "sgpv:lastPath";
const VAULT_DRAFT_KEY = "sgpv:vaultDraft";

export interface VaultDraft {
  pin?: string;
  viewLimit?: number;
  neverViewLimit?: boolean;
  selfDestruct?: boolean;
  downloadAllowed?: boolean;
  neverExpire?: boolean;
  expiryValue?: number;
  expiryUnit?: "minutes" | "hours" | "days";
  reminderText?: string;
  step?: number;
  // Note: actual File objects can't be serialized; we only persist already-uploaded keys
  uploadedKeys?: string[];
  pendingVaultId?: string;
  updatedAt?: number;
}

export const draftStore = {
  saveLastPath(path: string) {
    try {
      if (path && path !== "/auth") localStorage.setItem(LAST_PATH_KEY, path);
    } catch {}
  },
  getLastPath(): string | null {
    try {
      return localStorage.getItem(LAST_PATH_KEY);
    } catch {
      return null;
    }
  },
  clearLastPath() {
    try {
      localStorage.removeItem(LAST_PATH_KEY);
    } catch {}
  },
  saveVaultDraft(draft: VaultDraft) {
    try {
      localStorage.setItem(
        VAULT_DRAFT_KEY,
        JSON.stringify({ ...draft, updatedAt: Date.now() })
      );
    } catch {}
  },
  getVaultDraft(): VaultDraft | null {
    try {
      const raw = localStorage.getItem(VAULT_DRAFT_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as VaultDraft;
    } catch {
      return null;
    }
  },
  clearVaultDraft() {
    try {
      localStorage.removeItem(VAULT_DRAFT_KEY);
      sessionStorage.removeItem("_pendingVaultId");
    } catch {}
  },
};
