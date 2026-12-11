import { NextRequest, NextResponse } from "next/server";
import { readDB, writeDB } from "@/lib/store";
import { advanceProspect, generateDraft, toOutbox } from "@/lib/generator";

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const db = readDB();
  const idx = db.prospects.findIndex((p) => p.id === id);
  if (idx === -1) return NextResponse.json({ error: "Prospect not found" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const p = db.prospects[idx];
  const action = body.action as string | undefined;

  if (action === "advance") {
    db.prospects[idx] = advanceProspect(p);
  } else if (action === "approve") {
    if (!p.draft) p.draft = generateDraft(p);
    p.draft.status = "approved";
    p.stage = "approved";
    const mb = db.mailboxes[0];
    const mail = toOutbox(p, mb ? mb.email : "alex.rivera@gmail.com");
    db.outbox.unshift(mail);
    db.activity.unshift({
      id: `a-${Date.now()}`,
      text: `Draft approved and queued for ${p.company}`,
      at: new Date().toISOString(),
      kind: "draft",
    });
    db.prospects[idx] = p;
    writeDB(db);
    return NextResponse.json({ prospect: p, outboxId: mail.id });
  } else if (action === "reject") {
    if (p.draft) p.draft.status = "rejected";
    p.stage = "email_verified";
    db.activity.unshift({
      id: `a-${Date.now()}`,
      text: `Draft rejected for ${p.company}`,
      at: new Date().toISOString(),
      kind: "draft",
    });
    db.prospects[idx] = p;
  } else if (action === "regenerate_draft") {
    p.draft = generateDraft(p);
    p.stage = p.stage === "approved" ? "draft_ready" : p.stage;
    db.prospects[idx] = p;
  } else if (body.stage) {
    p.stage = body.stage;
    if (body.stage === "draft_ready" && !p.draft) p.draft = generateDraft(p);
    db.prospects[idx] = p;
  } else {
    // generic merge (edit draft etc.)
    if (body.draft) p.draft = { ...p.draft, ...body.draft };
    if (body.offerSummary) p.offerSummary = body.offerSummary;
    db.prospects[idx] = p;
  }

  writeDB(db);
  return NextResponse.json({ prospect: db.prospects[idx] });
}
