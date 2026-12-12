// Account storage (node runtime only — used inside API route handlers).
// Two credential sources, in priority order:
//   1. Environment variables AUTH_EMAIL + AUTH_PASSWORD (recommended on Vercel,
//      where the filesystem is not persistent).
//   2. A locally stored account (data/account.json) created through the
//      first-run "Create your account" flow.

import fs from "fs";
import path from "path";
import { randomBytes, scryptSync, timingSafeEqual } from "crypto";

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
const ACCOUNT_FILE = path.join(DATA_DIR, "account.json");

type StoredAccount = { email: string; salt: string; hash: string };

export function envCredentials(): { email: string; password: string } | null {
  if (process.env.AUTH_EMAIL && process.env.AUTH_PASSWORD) {
    return { email: process.env.AUTH_EMAIL, password: process.env.AUTH_PASSWORD };
  }
  return null;
}

function readStored(): StoredAccount | null {
  try {
    if (!fs.existsSync(ACCOUNT_FILE)) return null;
    return JSON.parse(fs.readFileSync(ACCOUNT_FILE, "utf-8")) as StoredAccount;
  } catch {
    return null;
  }
}

export function hasStoredAccount(): boolean {
  return readStored() !== null;
}

export function accountEmail(): string | null {
  return envCredentials()?.email ?? readStored()?.email ?? null;
}

export function createAccount(email: string, password: string): StoredAccount {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  const account: StoredAccount = { email: email.trim().toLowerCase(), salt, hash };
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(ACCOUNT_FILE, JSON.stringify(account, null, 2));
  return account;
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/** Returns the account email when credentials are valid, otherwise null. */
export function verifyCredentials(email: string, password: string): string | null {
  const env = envCredentials();
  if (env) {
    return email.trim().toLowerCase() === env.email.trim().toLowerCase() && password === env.password
      ? env.email
      : null;
  }
  const acc = readStored();
  if (!acc) return null;
  const candidate = scryptSync(password, acc.salt, 64).toString("hex");
  return safeEqual(candidate, acc.hash) && email.trim().toLowerCase() === acc.email ? acc.email : null;
}

/** True when nobody can log in yet: no env credentials and no stored account. */
export function needsSetup(): boolean {
  return envCredentials() === null && !hasStoredAccount();
}
