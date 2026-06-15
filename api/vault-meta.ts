export const config = { runtime: "edge" };

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

function deriveSixCharId(raw: string): string {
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

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export default async function handler(req: Request) {
  const url = new URL(req.url);
  const vaultId = url.searchParams.get("vaultId") || "";
  const origin = url.origin;

  // Fetch the SPA shell from the same deployment
  const shellRes = await fetch(`${origin}/index.html`, {
    headers: { "cache-control": "no-cache" },
  });
  let html = await shellRes.text();

  const id = deriveSixCharId(vaultId || "VAULT");
  const ogImage = `${origin}/api/og?id=${id}`;
  const pageUrl = `${origin}/v/${vaultId}`;
  const title = `Vault ${id} • SecretGPV`;
  const description = `A private SecretGPV vault. Enter the PIN to unlock.`;

  // Remove existing og:image / twitter:image / og:url / twitter:url tags so
  // crawlers see only the per-vault values.
  html = html
    .replace(/<meta\s+property=["']og:image(:secure_url|:type|:width|:height)?["'][^>]*>\s*/gi, "")
    .replace(/<meta\s+name=["']twitter:image["'][^>]*>\s*/gi, "")
    .replace(/<meta\s+property=["']og:url["'][^>]*>\s*/gi, "")
    .replace(/<meta\s+name=["']twitter:url["'][^>]*>\s*/gi, "")
    .replace(/<meta\s+property=["']og:title["'][^>]*>\s*/gi, "")
    .replace(/<meta\s+name=["']twitter:title["'][^>]*>\s*/gi, "")
    .replace(/<meta\s+property=["']og:description["'][^>]*>\s*/gi, "")
    .replace(/<meta\s+name=["']twitter:description["'][^>]*>\s*/gi, "")
    .replace(/<meta\s+name=["']description["'][^>]*>\s*/gi, "")
    .replace(/<title>[\s\S]*?<\/title>\s*/i, "");

  const injected = `
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}">
    <meta property="og:type" content="website">
    <meta property="og:url" content="${esc(pageUrl)}">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:image" content="${esc(ogImage)}">
    <meta property="og:image:secure_url" content="${esc(ogImage)}">
    <meta property="og:image:type" content="image/png">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:url" content="${esc(pageUrl)}">
    <meta name="twitter:title" content="${esc(title)}">
    <meta name="twitter:description" content="${esc(description)}">
    <meta name="twitter:image" content="${esc(ogImage)}">
  `;

  html = html.replace(/<\/head>/i, `${injected}\n</head>`);

  return new Response(html, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=300, s-maxage=300",
    },
  });
}
