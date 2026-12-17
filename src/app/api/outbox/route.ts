import { NextRequest, NextResponse } from "next/server";
import { loadDB, saveDB } from "@/lib/store";

export async function GET() {
  const db = await loadDB();
  return NextResponse.json({ outbox: db.outbox });
}

export async function PATCH(req: NextRequest) {
  const db = await loadDB();
  const body = await req.json();
  const idx = db.outbox.findIndex((e) => e.id === body.id);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (body.action === "send") {
    db.outbox[idx].status = "sent";
    db.outbox[idx].scheduledAt = new Date().toISOString();
    const p = db.prospects.find((x) => x.id === db.outbox[idx].prospectId);
    if (p) p.stage = "sent";
    const mb = db.mailboxes.find((m) => m.email === db.outbox[idx].mailboxEmail);
    if (mb) mb.sentToday += 1;
    db.activity.unshift({
      id: `a-${Date.now()}`,
      text: `Email sent to ${db.outbox[idx].company} via ${db.outbox[idx].mailboxEmail}`,
      at: new Date().toISOString(),
      kind: "sent",
    });
  } else if (body.action === "pause") {
    db.outbox[idx].status = "approved";
  } else if (body.status) {
    db.outbox[idx].status = body.status;
  }
  await saveDB(db);
  return NextResponse.json({ email: db.outbox[idx] });
}
