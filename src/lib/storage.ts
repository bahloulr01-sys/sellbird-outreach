// Serverless-safe storage engine.
//
// Modes (auto-detected, in priority order):
//   blob — Vercel Blob storage (persistent, production). Active when
//          BLOB_READ_WRITE_TOKEN is set (Dashboard → Storage → create a Blob
//          store and connect it to this project; the token is injected then).
//          Content is encrypted at rest with a key derived from AUTH_SECRET so
//          API keys / SMTP passwords are never stored in plaintext.
//   tmp  — ephemeral /tmp on Vercel (works with zero setup, survives per
//          serverless instance but resets when instances recycle). The UI
//          shows a banner asking to connect Blob for permanence.
//   file — local / self-hosted filesystem (DATA_DIR or ./data) — persistent.
//
// All reads/writes are serialized per instance to avoid racing mutations.

import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

export type StorageMode = "blob" | "tmp" | "file";

export function storageMode(): StorageMode {
  if (process.env.BLOB_READ_WRITE_TOKEN) return "blob";
  if (process.env.VERCEL) return "tmp";
  return "file";
}

export function storageInfo() {
  const mode = storageMode();
  return {
    mode,
    persistent: mode === "blob" || mode === "file",
    onVercel: !!process.env.VERCEL,
    blobConnected: !!process.env.BLOB_READ_WRITE_TOKEN,
  };
}

/* ---------------- encryption (blob mode) ---------------- */

function encKey(): Buffer {
  const secret = process.env.AUTH_SECRET || "sellbird-default-secret-change-me";
  return crypto.createHash("sha256").update(`sellbird-blob-v1:${secret}`).digest();
}

function encrypt(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", encKey(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString("base64")}:${tag.toString("base64")}:${enc.toString("base64")}`;
}

function decrypt(packed: string): string | null {
  try {
    const parts = packed.split(":");
    if (parts[0] !== "v1" || parts.length !== 4) return null;
    const decipher = crypto.createDecipheriv("aes-256-gcm", encKey(), Buffer.from(parts[1], "base64"));
    decipher.setAuthTag(Buffer.from(parts[2], "base64"));
    return Buffer.concat([decipher.update(Buffer.from(parts[3], "base64")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

/* ---------------- blob backend ---------------- */

type BlobModule = typeof import("@vercel/blob");
let blobMod: BlobModule | null = null;

async function blob(): Promise<BlobModule> {
  if (!blobMod) blobMod = await import("@vercel/blob");
  return blobMod;
}

async function blobReadJson<T>(key: string): Promise<T | null> {
  try {
    const { get } = await blob();
    const res = await get(key, { access: "private", useCache: false });
    if (!res) return null;
    const raw = await new Response(res.stream as unknown as ReadableStream).text();
    const plain = decrypt(raw);
    if (!plain) {
      console.error(`[storage] blob "${key}" could not be decrypted (AUTH_SECRET changed?) — starting fresh`);
      return null;
    }
    return JSON.parse(plain) as T;
  } catch (e) {
    // "not found" style errors just mean the document does not exist yet
    console.error("[storage] blob read failed:", e instanceof Error ? e.message : e);
    return null;
  }
}

async function blobWriteJson(key: string, value: unknown): Promise<void> {
  const { put } = await blob();
  await put(key, encrypt(JSON.stringify(value)), {
    access: "private",
    addRandomSuffix: false,
    contentType: "text/plain",
  });
}

/* ---------------- filesystem backend (file + tmp modes) ---------------- */

function fsDir(): string {
  if (process.env.DATA_DIR) return process.env.DATA_DIR;
  return storageMode() === "tmp" ? "/tmp/sellbird-data" : path.join(process.cwd(), "data");
}

async function fsReadJson<T>(key: string): Promise<T | null> {
  try {
    const file = path.join(fsDir(), key);
    return JSON.parse(await fs.readFile(file, "utf8")) as T;
  } catch {
    return null;
  }
}

async function fsWriteJson(key: string, value: unknown): Promise<void> {
  const dir = fsDir();
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, key), JSON.stringify(value, null, 2), "utf8");
}

/* ---------------- serialized public API ---------------- */

// One read-modify-write cycle at a time per instance; blob/tmp/file all funnel
// through here so mutations never interleave within a serverless instance.
let queue: Promise<unknown> = Promise.resolve();
function serialized<T>(fn: () => Promise<T>): Promise<T> {
  const next = queue.then(fn, fn);
  queue = next.catch(() => undefined);
  return next;
}

/** Reads a JSON document from the active storage backend (null when absent). */
export function readJson<T>(key: string): Promise<T | null> {
  const mode = storageMode();
  return serialized(() => (mode === "blob" ? blobReadJson<T>(key) : fsReadJson<T>(key)));
}

/** Writes a JSON document to the active storage backend (create or replace). */
export function writeJson<T>(key: string, value: T): Promise<void> {
  const mode = storageMode();
  return serialized(() => (mode === "blob" ? blobWriteJson(key, value) : fsWriteJson(key, value)));
}
