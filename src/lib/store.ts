import fs from "fs";
import path from "path";
import type { DBShape } from "./types";

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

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

export function readDB(): DBShape {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const db = defaultDB();
      writeDB(db);
      return db;
    }
    const db = JSON.parse(fs.readFileSync(DB_FILE, "utf-8")) as DBShape;
    // migration for DBs created before missions/chat existed
    if (!Array.isArray(db.missions)) db.missions = [];
    if (!Array.isArray(db.chat)) db.chat = [];
    return db;
  } catch {
    return defaultDB();
  }
}

export function writeDB(db: DBShape): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}
