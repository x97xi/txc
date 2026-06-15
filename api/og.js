import { ImageResponse } from "@vercel/og";
import React from "react";

export const config = { runtime: "edge" };

// 10 predefined modern gradients (CSS background strings)
const GRADIENTS = [
  "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
  "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
  "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
  "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
  "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
  "linear-gradient(135deg, #30cfd0 0%, #330867 100%)",
  "linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)",
  "linear-gradient(135deg, #ff9a9e 0%, #fad0c4 100%)",
  "linear-gradient(135deg, #5ee7df 0%, #b490ca 100%)",
  "linear-gradient(135deg, #2af598 0%, #009efd 100%)",
];

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

function deriveSixCharId(raw) {
  let h1 = 0x811c9dc5;
  let h2 = 0xdeadbeef;
  for (let i = 0; i < raw.length; i++) {
    const c = raw.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ c, 0x85ebca6b) >>> 0;
  }
  let out = "";
  const combined = (h1 >>> 0).toString() + (h2 >>> 0).toString();
  let n = BigInt(combined);
  const base = BigInt(ALPHABET.length);
  for (let i = 0; i < 6; i++) {
    const idx = Number(n % base);
    out = ALPHABET[idx] + out;
    n = n / base;
  }
  return out;
}

function sumCharCodes(s) {
  let total = 0;
  for (let i = 0; i < s.length; i++) total += s.charCodeAt(i);
  return total;
}

const h = React.createElement;

export default function handler(req) {
  try {
    const { searchParams } = new URL(req.url);
    const rawId = (searchParams.get("id") || "VAULT").trim();
    const id =
      /^[A-Z0-9]{6}$/i.test(rawId)
        ? rawId.toUpperCase()
        : deriveSixCharId(rawId);

    const gradient = GRADIENTS[sumCharCodes(id) % GRADIENTS.length];

    const tree = h(
      "div",
      {
        style: {
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: gradient,
          position: "relative",
          fontFamily: "system-ui, sans-serif",
        },
      },
      h(
        "div",
        {
          style: {
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "60px 90px",
            borderRadius: 40,
            background: "rgba(0,0,0,0.25)",
            border: "2px solid rgba(255,255,255,0.25)",
            boxShadow: "0 30px 80px rgba(0,0,0,0.35)",
          },
        },
        h(
          "div",
          {
            style: {
              fontSize: 36,
              color: "rgba(255,255,255,0.75)",
              letterSpacing: 12,
              marginBottom: 18,
              textTransform: "uppercase",
              fontWeight: 600,
            },
          },
          "Vault ID",
        ),
        h(
          "div",
          {
            style: {
              fontSize: 180,
              fontWeight: 900,
              color: "white",
              letterSpacing: 14,
              lineHeight: 1,
              textShadow: "0 8px 30px rgba(0,0,0,0.45)",
            },
          },
          id,
        ),
      ),
      h(
        "div",
        {
          style: {
            position: "absolute",
            bottom: 40,
            right: 50,
            display: "flex",
            alignItems: "center",
            fontSize: 34,
            fontWeight: 800,
            color: "white",
            letterSpacing: 1.5,
            textShadow: "0 3px 12px rgba(0,0,0,0.4)",
          },
        },
        "Secret",
        h("span", { style: { color: "#00ff99" } }, "GPV"),
      ),
    );

    return new ImageResponse(tree, {
      width: 1200,
      height: 630,
      headers: {
        "Cache-Control": "public, max-age=86400, s-maxage=86400, immutable",
      },
    });
  } catch (e) {
    return new Response(`OG error: ${e && e.message ? e.message : e}`, {
      status: 500,
    });
  }
}
