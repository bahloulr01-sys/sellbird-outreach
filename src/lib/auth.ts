// Edge-safe session helpers (uses Web Crypto only — works in middleware AND node routes)

export const COOKIE_NAME = "sellbird_session";
const TTL_MS = 30 * 24 * 3600 * 1000; // 30 days

function secret(): string {
  return process.env.AUTH_SECRET || "sellbird-default-secret-change-me";
}

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function hex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmac(data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data)));
}

/** Create a signed session token: base64url(payload).base64url(hmac) */
export async function createToken(): Promise<string> {
  const payload = { exp: Date.now() + TTL_MS };
  const body = b64url(new TextEncoder().encode(JSON.stringify(payload)));
  return `${body}.${await hmac(body)}`;
}

/** Verify a session token (signature + expiry). */
export async function verifyToken(token?: string | null): Promise<boolean> {
  if (!token) return false;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return false;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if ((await hmac(body)) !== sig) return false;
  try {
    const payload = JSON.parse(atob(body.replace(/-/g, "+").replace(/_/g, "/"))) as { exp?: number };
    return typeof payload.exp === "number" && payload.exp > Date.now();
  } catch {
    return false;
  }
}

export const SESSION_COOKIE = {
  name: COOKIE_NAME,
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: TTL_MS / 1000,
  secure: process.env.NODE_ENV === "production",
};
