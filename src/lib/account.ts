// Account storage (async — works on every backend, see ./storage.ts).
// Two credential sources, in priority order:
//   1. Environment variables AUTH_EMAIL + AUTH_PASSWORD (recommended on Vercel,
//      stateless and always available).
//   2. A stored account (account.json in the active storage backend) created
//      through the first-run "Create your account" flow. On Vercel Blob this is
//      persistent; in ephemeral /tmp mode it lives per instance until Blob is
//      connected.

import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { readJson, writeJson } from "./storage";

type StoredAccount = { email: string; salt: string; hash: string };

export function envCredentials(): { email: string; password: string } | null {
  if (process.env.AUTH_EMAIL && process.env.AUTH_PASSWORD) {
    return { email: process.env.AUTH_EMAIL, password: process.env.AUTH_PASSWORD };
  }
  return null;
}

async function readStored(): Promise<StoredAccount | null> {
  try {
    return await readJson<StoredAccount>("account.json");
  } catch {
    return null;
  }
}

export async function hasStoredAccount(): Promise<boolean> {
  return (await readStored()) !== null;
}

export async function accountEmail(): Promise<string | null> {
  return envCredentials()?.email ?? (await readStored())?.email ?? null;
}

export async function createAccount(email: string, password: string): Promise<StoredAccount> {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  const account: StoredAccount = { email: email.trim().toLowerCase(), salt, hash };
  await writeJson("account.json", account);
  return account;
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/** Returns the account email when credentials are valid, otherwise null. */
export async function verifyCredentials(email: string, password: string): Promise<string | null> {
  const env = envCredentials();
  if (env) {
    return email.trim().toLowerCase() === env.email.trim().toLowerCase() && password === env.password
      ? env.email
      : null;
  }
  const acc = await readStored();
  if (!acc) return null;
  const candidate = scryptSync(password, acc.salt, 64).toString("hex");
  return safeEqual(candidate, acc.hash) && email.trim().toLowerCase() === acc.email ? acc.email : null;
}

/** True when nobody can log in yet: no env credentials and no stored account. */
export async function needsSetup(): Promise<boolean> {
  return envCredentials() === null && !(await hasStoredAccount());
}
