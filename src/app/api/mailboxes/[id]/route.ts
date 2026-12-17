import { NextRequest, NextResponse } from "next/server";
import { loadDB, saveDB } from "@/lib/store";

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const db = await loadDB();
  const idx = db.mailboxes.findIndex((m) => m.id === id);
  if (idx === -1) return NextResponse.json({ error: "Mailbox not found" }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  if (body.dailyLimit) db.mailboxes[idx].dailyLimit = Math.max(1, Number(body.dailyLimit));
  if (body.warmupStatus) db.mailboxes[idx].warmupStatus = body.warmupStatus;
  await saveDB(db);
  return NextResponse.json({ mailbox: db.mailboxes[idx] });
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const db = await loadDB();
  const removed = db.mailboxes.find((m) => m.id === id);
  db.mailboxes = db.mailboxes.filter((m) => m.id !== id);
  if (removed) {
    db.activity.unshift({
      id: `a-${Date.now()}`,
      text: `Mailbox disconnected: ${removed.email}`,
      at: new Date().toISOString(),
      kind: "mailbox",
    });
  }
  await saveDB(db);
  return NextResponse.json({ ok: true });
}
