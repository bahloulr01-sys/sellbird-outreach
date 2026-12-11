import fs from "fs";
import path from "path";
import { seedProspects } from "./seed";
import type { DBShape } from "./types";

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

export function defaultDB(): DBShape {
  return {
    prospects: seedProspects(),
    mailboxes: [
      {
        id: "mb-01",
        email: "alex.rivera@gmail.com",
        type: "gmail",
        dailyLimit: 40,
        sentToday: 18,
        warmupStatus: "ready",
        health: 94,
        connectedAt: new Date(Date.now() - 45 * 86400000).toISOString(),
      },
      {
        id: "mb-02",
        email: "outreach@riveramail.com",
        type: "workspace",
        dailyLimit: 60,
        sentToday: 41,
        warmupStatus: "warming",
        health: 88,
        connectedAt: new Date(Date.now() - 12 * 86400000).toISOString(),
      },
    ],
    aiProviders: [
      { id: "ai-01", key: "openai", name: "OpenAI", apiKey: "", model: "gpt-4o", status: "not_configured" },
      { id: "ai-02", key: "anthropic", name: "Anthropic", apiKey: "", model: "claude-sonnet-4-5", status: "not_configured" },
      { id: "ai-03", key: "gemini", name: "Google Gemini", apiKey: "", model: "gemini-2.5-pro", status: "not_configured" },
      { id: "ai-04", key: "custom", name: "Custom OpenAI-compatible endpoint", apiKey: "", model: "", status: "not_configured" },
    ],
    outbox: [
      {
        id: "ob-01",
        prospectId: "ob-ref-1",
        company: "Copperline Roofing",
        toName: "Marcus Oduya",
        toEmail: "marcus@copperlineroofing.com",
        subject: "Getting more from the May hail rush",
        body: "Hi Marcus,\n\nSaw you're hiring three estimators — smart timing with hail season around the corner...",
        status: "sent",
        mailboxEmail: "alex.rivera@gmail.com",
        scheduledAt: new Date(Date.now() - 2 * 3600000).toISOString(),
        createdAt: new Date(Date.now() - 6 * 3600000).toISOString(),
        opened: true,
        replied: false,
      },
      {
        id: "ob-02",
        prospectId: "ob-ref-2",
        company: "Meridian Auto Care",
        toName: "Sofia Brandt",
        toEmail: "sofia@meridianautocare.com",
        subject: "Book appointments online before the EV wave hits",
        body: "Hi Sofia,\n\nCongrats on the EV service certification — that's a real differentiator in Columbus...",
        status: "sent",
        mailboxEmail: "outreach@riveramail.com",
        scheduledAt: new Date(Date.now() - 26 * 3600000).toISOString(),
        createdAt: new Date(Date.now() - 30 * 3600000).toISOString(),
        opened: true,
        replied: true,
      },
      {
        id: "ob-03",
        prospectId: "ob-ref-3",
        company: "Alder & Ash Furniture",
        toName: "Grant Holloway",
        toEmail: "grant@alderandash.com",
        subject: "Your Etsy shop is beating your own site 4 to 1",
        body: "Hi Grant,\n\n2,300 sales on Etsy and a brand-new showroom on the way — congrats...",
        status: "approved",
        mailboxEmail: "alex.rivera@gmail.com",
        scheduledAt: new Date(Date.now() + 3 * 3600000).toISOString(),
        createdAt: new Date(Date.now() - 2 * 3600000).toISOString(),
      },
      {
        id: "ob-04",
        prospectId: "ob-ref-4",
        company: "Bluestem Accounting",
        toName: "Ellen Cho",
        toEmail: "echo@bluestemcpa.com",
        subject: "A client portal before next tax season?",
        body: "Hi Ellen,\n\nI saw the document-request workflow in your job listing and had a thought...",
        status: "scheduled",
        mailboxEmail: "outreach@riveramail.com",
        scheduledAt: new Date(Date.now() + 20 * 3600000).toISOString(),
        createdAt: new Date(Date.now() - 1 * 3600000).toISOString(),
      },
    ],
    activity: [
      { id: "a-1", text: "Meridian Auto Care replied to your outreach email", at: new Date(Date.now() - 40 * 60000).toISOString(), kind: "reply" },
      { id: "a-2", text: "8 emails sent via outreach@riveramail.com", at: new Date(Date.now() - 3 * 3600000).toISOString(), kind: "sent" },
      { id: "a-3", text: "5 new prospects discovered in Home Services (Denver)", at: new Date(Date.now() - 5 * 3600000).toISOString(), kind: "found" },
      { id: "a-4", text: "Draft ready for Harbor & Vine — awaiting approval", at: new Date(Date.now() - 7 * 3600000).toISOString(), kind: "draft" },
      { id: "a-5", text: "alex.rivera@gmail.com reached warmup milestone: 94 health score", at: new Date(Date.now() - 9 * 3600000).toISOString(), kind: "mailbox" },
    ],
    missions: [],
    chat: [],
    style: {
      tone: "friendly",
      language: "English",
      signature: "Best,\nAlex Rivera\nGrowth Partners Studio",
      offerTemplate:
        "We help {{industry}} businesses in {{location}} fix the exact gaps we found on your website: {{signals}}. Typical result for similar clients: 20-30% more booked inquiries within 60 days.",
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
