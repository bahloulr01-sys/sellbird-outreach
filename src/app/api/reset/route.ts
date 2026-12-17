import { NextResponse } from "next/server";
import { loadDB, saveDB } from "@/lib/store";
import { addChat } from "@/lib/agent";

/** Wipes all demo/seed data (prospects, outbox, missions, chat, mailboxes, activity)
 *  but keeps connected AI providers and mailboxes with their credentials. */
export async function POST() {
  const db = await loadDB();
  db.prospects = [];
  db.outbox = [];
  db.missions = [];
  db.chat = [];
  db.activity = [];
  db.mailboxes = db.mailboxes.filter((mb) => mb.smtp?.host && mb.smtp?.pass);
  addChat(db, null, "system", "Demo data cleared. Your connected AI providers and real mailboxes were kept. The dashboard now starts from zero — run a mission from the Mission Chat.");
  await saveDB(db);
  return NextResponse.json({ ok: true });
}
