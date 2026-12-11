import { NextRequest, NextResponse } from "next/server";
import { readDB, writeDB } from "@/lib/store";
import type { Mailbox } from "@/lib/types";

export async function GET() {
  const db = readDB();
  return NextResponse.json({ mailboxes: db.mailboxes });
}

export async function POST(req: NextRequest) {
  const db = readDB();
  const body = await req.json();
  const mb: Mailbox = {
    id: `mb-${Date.now()}`,
    email: String(body.email || "new.mailbox@gmail.com"),
    type: body.type === "smtp" || body.type === "workspace" ? body.type : "gmail",
    dailyLimit: Number(body.dailyLimit) || 40,
    sentToday: 0,
    warmupStatus: "warming",
    health: 80,
    connectedAt: new Date().toISOString(),
  };
  db.mailboxes.push(mb);
  db.activity.unshift({
    id: `a-${Date.now()}`,
    text: `Mailbox connected: ${mb.email}`,
    at: new Date().toISOString(),
    kind: "mailbox",
  });
  writeDB(db);
  return NextResponse.json({ mailbox: mb });
}
