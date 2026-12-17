import { NextRequest, NextResponse } from "next/server";
import { loadDB, saveDB } from "@/lib/store";
import { verifySMTP } from "@/lib/mailer";
import type { Mailbox } from "@/lib/types";

export async function GET() {
  const db = await loadDB();
  return NextResponse.json({ mailboxes: db.mailboxes });
}

export async function POST(req: NextRequest) {
  const db = await loadDB();
  const body = await req.json();

  // Real credential check for an existing mailbox
  if (body.action === "verify" && body.id) {
    const mb = db.mailboxes.find((m) => m.id === body.id);
    if (!mb) return NextResponse.json({ error: "Mailbox not found" }, { status: 404 });
    const r = await verifySMTP(mb);
    if (r.ok) db.activity.unshift({ id: `a-${Date.now()}`, text: `SMTP credentials verified for ${mb.email}`, at: new Date().toISOString(), kind: "mailbox" });
    await saveDB(db);
    return NextResponse.json({ ok: r.ok, error: r.error ?? null });
  }

  // Add SMTP credentials to an existing mailbox
  if (body.action === "credentials" && body.id && body.smtp) {
    const idx = db.mailboxes.findIndex((m) => m.id === body.id);
    if (idx === -1) return NextResponse.json({ error: "Mailbox not found" }, { status: 404 });
    const { host, port, user, pass } = body.smtp;
    db.mailboxes[idx].smtp = {
      host: String(host || (db.mailboxes[idx].type === "gmail" ? "smtp.gmail.com" : "")),
      port: Number(port) || 587,
      user: String(user || db.mailboxes[idx].email),
      pass: String(pass || ""),
    };
    await saveDB(db);
    return NextResponse.json({ mailbox: db.mailboxes[idx] });
  }

  // Connect a new mailbox, optionally with SMTP credentials right away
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
  if (body.smtp?.pass) {
    mb.smtp = {
      host: String(body.smtp.host || (mb.type === "gmail" ? "smtp.gmail.com" : "")),
      port: Number(body.smtp.port) || 587,
      user: String(body.smtp.user || mb.email),
      pass: String(body.smtp.pass),
    };
    mb.warmupStatus = "ready";
    mb.health = 90;
  }
  db.mailboxes.push(mb);
  db.activity.unshift({
    id: `a-${Date.now()}`,
    text: `Mailbox connected: ${mb.email}${mb.smtp ? " (real SMTP credentials stored)" : ""}`,
    at: new Date().toISOString(),
    kind: "mailbox",
  });
  await saveDB(db);
  return NextResponse.json({ mailbox: mb });
}
