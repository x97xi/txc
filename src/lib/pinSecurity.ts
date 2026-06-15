import bcrypt from "bcryptjs";
import { doc, getDoc, setDoc, updateDoc, deleteField, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";
import jsPDF from "jspdf";

export interface RecoveryCodeRecord {
  hash: string;
  used: boolean;
  usedAt?: any;
}

export interface PinSecurityDoc {
  pinHash?: string;
  /** New 3-code system */
  recoveryCodes?: RecoveryCodeRecord[];
  /** Legacy single recovery ID (auto-migrated) */
  recoveryId?: string;
  recoveryDownloaded?: boolean;
  downloadAllowed?: boolean;
  failedAttempts?: number;
  lockedUntil?: any;
  updatedAt?: any;
  createdAt?: any;
}

const ref = (uid: string) => doc(db, "user_security", uid);
const PIN_LEN = 6;

export async function getSecurity(uid: string): Promise<PinSecurityDoc | null> {
  const snap = await getDoc(ref(uid));
  return snap.exists() ? (snap.data() as PinSecurityDoc) : null;
}

function gen6(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function generateRecoveryCodes(): string[] {
  const set = new Set<string>();
  while (set.size < 3) set.add(gen6());
  return Array.from(set);
}

async function hashStr(s: string) { return bcrypt.hash(s, 10); }

async function hashCodes(plain: string[]): Promise<RecoveryCodeRecord[]> {
  const out: RecoveryCodeRecord[] = [];
  for (const c of plain) out.push({ hash: await bcrypt.hash(c, 10), used: false });
  return out;
}

export async function verifyPin(uid: string, pin: string): Promise<boolean> {
  const sec = await getSecurity(uid);
  if (!sec?.pinHash) return false;
  return bcrypt.compare(pin, sec.pinHash);
}

/** Setup new PIN. Returns 3 plain recovery codes (show ONCE). */
export async function setupPin(uid: string, pin: string): Promise<{ codes: string[] }> {
  if (pin.length !== PIN_LEN) throw new Error(`PIN must be ${PIN_LEN} digits`);
  const codes = generateRecoveryCodes();
  const recoveryCodes = await hashCodes(codes);
  const pinHash = await hashStr(pin);
  await setDoc(ref(uid), {
    pinHash,
    recoveryCodes,
    recoveryId: deleteField(),
    recoveryDownloaded: false,
    downloadAllowed: true,
    failedAttempts: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }, { merge: true });
  return { codes };
}

/** Change PIN with old PIN verification. */
export async function changePin(uid: string, oldPin: string, newPin: string): Promise<boolean> {
  if (newPin.length !== PIN_LEN) return false;
  const ok = await verifyPin(uid, oldPin);
  if (!ok) return false;
  const pinHash = await hashStr(newPin);
  await updateDoc(ref(uid), { pinHash, updatedAt: serverTimestamp() });
  return true;
}

/**
 * Reset PIN with one of the recovery codes.
 * - Auto-migrates from legacy single recoveryId.
 * - Marks the matched code as used.
 * - If all 3 used, generates 3 fresh codes and returns them.
 */
export async function resetPinWithRecovery(
  uid: string,
  recoveryCode: string,
  newPin: string
): Promise<{ ok: boolean; freshCodes?: string[] }> {
  if (newPin.length !== PIN_LEN) return { ok: false };
  const sec = await getSecurity(uid);
  if (!sec) return { ok: false };

  // Migration path: legacy single recoveryId
  if (sec.recoveryId && (!sec.recoveryCodes || sec.recoveryCodes.length === 0)) {
    if (sec.recoveryId !== recoveryCode) return { ok: false };
    const pinHash = await hashStr(newPin);
    const codes = generateRecoveryCodes();
    const recoveryCodes = await hashCodes(codes);
    await updateDoc(ref(uid), {
      pinHash,
      recoveryId: deleteField(),
      recoveryCodes,
      recoveryDownloaded: false,
      failedAttempts: 0,
      updatedAt: serverTimestamp(),
    });
    return { ok: true, freshCodes: codes };
  }

  if (!sec.recoveryCodes || sec.recoveryCodes.length === 0) return { ok: false };

  // Find a matching unused code
  let matchIdx = -1;
  for (let i = 0; i < sec.recoveryCodes.length; i++) {
    const r = sec.recoveryCodes[i];
    if (r.used) continue;
    if (await bcrypt.compare(recoveryCode, r.hash)) { matchIdx = i; break; }
  }
  if (matchIdx === -1) return { ok: false };

  const updated = sec.recoveryCodes.map((r, i) => i === matchIdx ? { ...r, used: true, usedAt: new Date().toISOString() } : r);
  const pinHash = await hashStr(newPin);

  const allUsed = updated.every(r => r.used);
  if (allUsed) {
    const fresh = generateRecoveryCodes();
    const freshHashed = await hashCodes(fresh);
    await updateDoc(ref(uid), {
      pinHash,
      recoveryCodes: freshHashed,
      recoveryDownloaded: false,
      failedAttempts: 0,
      updatedAt: serverTimestamp(),
    });
    return { ok: true, freshCodes: fresh };
  }

  await updateDoc(ref(uid), { pinHash, recoveryCodes: updated, failedAttempts: 0, updatedAt: serverTimestamp() });
  return { ok: true };
}

/** Auto-migration helper: if user has legacy recoveryId but no codes, regenerate. */
export async function ensureRecoveryCodes(uid: string): Promise<string[] | null> {
  const sec = await getSecurity(uid);
  if (!sec?.pinHash) return null;
  if (sec.recoveryCodes && sec.recoveryCodes.length > 0) return null;
  const codes = generateRecoveryCodes();
  const recoveryCodes = await hashCodes(codes);
  await updateDoc(ref(uid), {
    recoveryCodes,
    recoveryId: deleteField(),
    recoveryDownloaded: false,
    updatedAt: serverTimestamp(),
  });
  return codes;
}

export async function removePin(uid: string, currentPin: string): Promise<boolean> {
  const ok = await verifyPin(uid, currentPin);
  if (!ok) return false;
  await updateDoc(ref(uid), {
    pinHash: deleteField(),
    recoveryCodes: deleteField(),
    recoveryId: deleteField(),
    recoveryDownloaded: false,
    failedAttempts: 0,
    updatedAt: serverTimestamp(),
  });
  return true;
}

export async function setDownloadAllowed(uid: string, allowed: boolean) {
  await setDoc(ref(uid), { downloadAllowed: allowed, updatedAt: serverTimestamp() }, { merge: true });
}

export async function markRecoveryDownloaded(uid: string) {
  await updateDoc(ref(uid), { recoveryDownloaded: true });
}

/** Track failed unlock attempts for cooldown. */
export async function recordFailedAttempt(uid: string): Promise<{ lockedUntil: number | null; attempts: number }> {
  const sec = await getSecurity(uid);
  const attempts = (sec?.failedAttempts || 0) + 1;
  let lockedUntil: number | null = null;
  if (attempts >= 5) lockedUntil = Date.now() + 60_000; // 1-min cooldown after 5 wrong
  await updateDoc(ref(uid), {
    failedAttempts: attempts,
    lockedUntil: lockedUntil ? new Date(lockedUntil).toISOString() : null,
  });
  return { lockedUntil, attempts };
}

export async function clearFailedAttempts(uid: string) {
  await updateDoc(ref(uid), { failedAttempts: 0, lockedUntil: null });
}

// =============== Recovery code download (PDF + TXT) ===============

export function downloadRecoveryTxt(opts: { codes: string[]; userEmail?: string; displayName?: string }) {
  const txt = [
    "SecretGPV — Vault Recovery Codes",
    "================================",
    `Account: ${opts.displayName || "—"}`,
    `Email:   ${opts.userEmail || "—"}`,
    `Generated: ${new Date().toLocaleString()}`,
    "",
    "RECOVERY CODES (each works ONLY once):",
    ...opts.codes.map((c, i) => `  ${i + 1}.  ${c}`),
    "",
    "WARNING: Keep these codes secret. Anyone with a code + your account",
    "can reset your PIN. After all 3 are used, new codes will be generated.",
  ].join("\n");
  const blob = new Blob([txt], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `SecretGPV-Recovery-Codes.txt`; a.click();
  URL.revokeObjectURL(url);
}

export function downloadRecoveryPdf(opts: { codes?: string[]; recoveryId?: string; userEmail?: string; displayName?: string }) {
  const codes = opts.codes && opts.codes.length ? opts.codes : (opts.recoveryId ? [opts.recoveryId] : []);
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const w = pdf.internal.pageSize.getWidth();

  pdf.setFillColor(15, 23, 42);
  pdf.rect(0, 0, w, 110, "F");
  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(22);
  pdf.text("SecretGPV — Vault Recovery", 40, 55);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(11);
  pdf.text("Confidential — keep this document safe", 40, 80);

  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(13);
  pdf.text("Account", 40, 160);
  pdf.setFont("helvetica", "bold");
  pdf.text(opts.displayName || "—", 140, 160);
  pdf.setFont("helvetica", "normal");
  pdf.text("Email", 40, 185);
  pdf.setFont("helvetica", "bold");
  pdf.text(opts.userEmail || "—", 140, 185);

  pdf.setDrawColor(34, 197, 94);
  pdf.setLineWidth(2);
  const boxH = 50 + codes.length * 50;
  pdf.roundedRect(40, 220, w - 80, boxH, 12, 12);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(11);
  pdf.setTextColor(100, 116, 139);
  pdf.text("YOUR RECOVERY CODES (each works ONCE)", 60, 250);
  pdf.setTextColor(15, 23, 42);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(28);
  codes.forEach((c, i) => {
    pdf.text(`${i + 1}.   ${c}`, w / 2, 295 + i * 50, { align: "center" });
  });

  const warnY = 240 + boxH;
  pdf.setFillColor(254, 242, 242);
  pdf.roundedRect(40, warnY, w - 80, 130, 10, 10, "F");
  pdf.setTextColor(153, 27, 27);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(13);
  pdf.text("⚠ Important", 60, warnY + 30);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(11);
  pdf.setTextColor(127, 29, 29);
  const warning = "Each recovery code can be used ONE time. After all codes are used, new ones are generated automatically. Do NOT share these codes. If you lose both your PIN and these codes, your vault access cannot be restored.";
  const lines = pdf.splitTextToSize(warning, w - 120);
  pdf.text(lines, 60, warnY + 55);

  pdf.setTextColor(148, 163, 184);
  pdf.setFontSize(9);
  pdf.text(`Generated: ${new Date().toLocaleString()}`, 40, 800);
  pdf.text("SecretGPV © All rights reserved", w - 40, 800, { align: "right" });

  pdf.save(`SecretGPV-Recovery-Codes.pdf`);
}
