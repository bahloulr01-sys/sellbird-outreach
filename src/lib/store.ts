// Application database (single JSON document) on the serverless-safe
// storage engine. See ./storage.ts for the backend modes (blob / tmp / file).

import { readJson, writeJson } from "./storage";
import type { DBShape } from "./types";

export function defaultDB(): DBShape {
  return {
    // Real-data start: no fake prospects, mailboxes, emails or activity.
    // The agent creates everything from your connected AI + mailbox accounts.
    prospects: [],
    mailboxes: [],
    aiProviders: [
      { id: "ai-01", key: "openai", name: "OpenAI", apiKey: "", model: "gpt-4o", status: "not_configured" },
      { id: "ai-02", key: "anthropic", name: "Anthropic", apiKey: "", model: "claude-sonnet-4-5", status: "not_configured" },
      { id: "ai-03", key: "gemini", name: "Google Gemini", apiKey: "", model: "gemini-2.5-pro", status: "not_configured" },
      { id: "ai-04", key: "custom", name: "Custom OpenAI-compatible endpoint", apiKey: "", model: "", status: "not_configured" },
    ],
    outbox: [],
    activity: [
      { id: "a-0", text: "Workspace ready — connect an AI provider and a mailbox, then give the agent a mission in Mission Chat", at: new Date().toISOString(), kind: "system" },
    ],
    missions: [],
    chat: [],
    style: {
      tone: "friendly",
      language: "English",
      signature: "",
      offerTemplate: "",
    },
  };
}

/** Loads the database, creating the default document when absent. */
export async function loadDB(): Promise<DBShape> {
  const db = await readJson<DBShape>("db.json");
  if (!db) {
    const fresh = defaultDB();
    await saveDB(fresh);
    return fresh;
  }
  // migration for DBs created before missions/chat existed
  if (!Array.isArray(db.missions)) db.missions = [];
  if (!Array.isArray(db.chat)) db.chat = [];
  return db;
}

/** Persists the database to the active storage backend. */
export async function saveDB(db: DBShape): Promise<void> {
  await writeJson("db.json", db);
}
