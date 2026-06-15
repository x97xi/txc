// Encodes/decodes vault IDs so the real UUID never appears in shareable URLs.
// Reversible (not cryptographically secure) — just obfuscation for clean,
// non-guessable share links. PIN protection remains the real security layer.

const SALT = "sgpv_v1_"; // bump this if you ever need to invalidate old links

/**
 * Turns a real vault ID (e.g. "6a2942ec-36fc-8322-aada-4b1354286dcd")
 * into a short, URL-safe, masked code.
 */
export function encodeVaultId(vaultId: string): string {
  const raw = SALT + vaultId;
  const b64 = btoa(unescape(encodeURIComponent(raw)));
  // Make it URL-safe and trim padding
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * Reverses encodeVaultId. Returns null if the code is invalid/corrupted.
 */
export function decodeVaultId(code: string): string | null {
  try {
    let b64 = code.replace(/-/g, "+").replace(/_/g, "/");
    // Restore padding
    while (b64.length % 4) b64 += "=";
    const raw = decodeURIComponent(escape(atob(b64)));
    if (!raw.startsWith(SALT)) return null;
    return raw.slice(SALT.length);
  } catch {
    return null;
  }
}

/**
 * Builds a full shareable vault URL using the masked code.
 */
export function buildVaultShareUrl(vaultId: string, origin: string = window.location.origin): string {
  return `${origin}/v/${encodeVaultId(vaultId)}`;
}

