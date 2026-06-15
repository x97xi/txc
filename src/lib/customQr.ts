import JSON5 from "json5";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

/**
 * Custom QR (CQR) — safe parser + loader.
 *
 * SECURITY: We do NOT execute admin-supplied code with eval / new Function.
 * The admin pastes a snippet like:
 *
 *   const qr = new QRCodeStyling({ width: 300, ...options... });
 *
 * We extract the object literal between the first "{" and the matching last "}"
 * and parse it with JSON5 (handles unquoted keys, single quotes, trailing commas
 * and comments). Only a whitelisted set of top-level keys is kept; anything that
 * smells like code (function bodies, arrow functions, javascript: URLs, <script>)
 * is rejected.
 */

export interface CustomQrDoc {
  uid: string;
  numericUid?: string;
  userName?: string;
  email?: string;
  qrDesignCode: string;
  logoUrl?: string | null;
  createdAt?: any;
  updatedAt?: any;
  createdByAdmin?: string;
}

const ALLOWED_KEYS = new Set([
  "width",
  "height",
  "type",
  "margin",
  "shape",
  "qrOptions",
  "dotsOptions",
  "cornersSquareOptions",
  "cornersDotOptions",
  "backgroundOptions",
  "imageOptions",
]);

const FORBIDDEN_PATTERNS = [
  /function\s*\(/i,
  /=>/,
  /<script/i,
  /javascript:/i,
  /\beval\b/i,
  /\bnew\s+Function\b/i,
  /\bimport\s*\(/i,
  /\brequire\s*\(/i,
];

export interface ParsedQrConfig {
  ok: boolean;
  config?: Record<string, any>;
  error?: string;
}

/** Extract the first balanced {...} object literal from a snippet. */
function extractObjectLiteral(src: string): string | null {
  const start = src.indexOf("{");
  if (start === -1) return null;
  let depth = 0;
  let inStr: string | null = null;
  let esc = false;
  for (let i = start; i < src.length; i++) {
    const ch = src[i];
    if (inStr) {
      if (esc) { esc = false; continue; }
      if (ch === "\\") { esc = true; continue; }
      if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") { inStr = ch; continue; }
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return src.slice(start, i + 1);
    }
  }
  return null;
}

export function parseQrDesignCode(code: string): ParsedQrConfig {
  if (!code || !code.trim()) return { ok: false, error: "Empty code" };

  for (const re of FORBIDDEN_PATTERNS) {
    if (re.test(code)) return { ok: false, error: `Forbidden pattern: ${re}` };
  }

  const literal = extractObjectLiteral(code);
  if (!literal) return { ok: false, error: "No object literal found" };

  let parsed: any;
  try {
    parsed = JSON5.parse(literal);
  } catch (e: any) {
    return { ok: false, error: `Parse error: ${e?.message || e}` };
  }
  if (!parsed || typeof parsed !== "object") return { ok: false, error: "Not an object" };

  const cleaned: Record<string, any> = {};
  for (const k of Object.keys(parsed)) {
    if (ALLOWED_KEYS.has(k)) cleaned[k] = parsed[k];
  }
  // Always drop data/image — they are injected at render time.
  delete cleaned.data;
  delete cleaned.image;
  return { ok: true, config: cleaned };
}

/** Merge custom config over a default base, with `data` and optional `image`. */
export function mergeQrConfig(
  base: Record<string, any>,
  custom: Record<string, any>,
  data: string,
  logoUrl?: string | null,
): Record<string, any> {
  const merged: Record<string, any> = { ...base, ...custom, data };
  if (logoUrl) {
    merged.image = logoUrl;
    merged.imageOptions = {
      crossOrigin: "anonymous",
      margin: 10,
      imageSize: 0.3,
      ...(base.imageOptions || {}),
      ...(custom.imageOptions || {}),
    };
  } else {
    // No logo at all — strip image fields so no placeholder shows.
    delete merged.image;
    delete merged.imageOptions;
  }
  return merged;
}

/** Fetch a user's custom QR design doc by Firebase uid. */
export async function loadCustomQr(uid: string | undefined | null): Promise<CustomQrDoc | null> {
  if (!uid) return null;
  try {
    const snap = await getDoc(doc(db, "custom_qr_designs", uid));
    if (!snap.exists()) return null;
    return snap.data() as CustomQrDoc;
  } catch {
    return null;
  }
}
