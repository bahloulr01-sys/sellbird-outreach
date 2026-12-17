import { NextRequest, NextResponse } from "next/server";
import { loadDB, saveDB } from "@/lib/store";
import { aiDraft } from "@/lib/agent";
import { toOutbox } from "@/lib/generator";
import type { Prospect } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Honest, non-fabricated fallback draft used only when no AI provider is connected. */
function fallbackDraft(p: Prospect): { subject: string; body: string } {
  const first = p.contactName.split(" ")[0];
  const signals = p.signals.length ? p.signals.join(", ") : "their online presence";
  return {
    subject: `A quick idea for ${p.company}`,
    body: `Hi ${first},

I came across ${p.company} while looking at ${p.industry.toLowerCase()} businesses${p.location ? ` in ${p.location}` : ""}. A few things stood out to me: ${signals}.

Connect an AI provider in AI Settings and I will write a fully personalized, researched offer for you — this is a plain template because no AI provider is connected yet.

Would a short call be worth it?

Best`,
  };
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const db = await loadDB();
  const idx = db.prospects.findIndex((p) => p.id === id);
  if (idx === -1) return NextResponse.json({ error: "Prospect not found" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const p = db.prospects[idx];
  const action = body.action as string | undefined;

  if (action === "approve") {
    if (!p.draft) {
      const d = (await aiDraft(db, p)) ?? fallbackDraft(p);
      p.draft = { ...d, status: "pending" };
    }
    p.draft.status = "approved";
    p.stage = "approved";
    const mb = db.mailboxes[0];
    const mail = toOutbox(p, mb ? mb.email : "no-mailbox-connected");
    db.outbox.unshift(mail);
    db.activity.unshift({
      id: `a-${Date.now()}`,
      text: `Draft approved and queued for ${p.company}`,
      at: new Date().toISOString(),
      kind: "draft",
    });
    db.prospects[idx] = p;
    await saveDB(db);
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
    // Real AI drafting through the connected provider; honest fallback otherwise.
    const d = (await aiDraft(db, p)) ?? fallbackDraft(p);
    p.draft = { ...d, status: "pending" };
    p.stage = p.stage === "approved" ? "draft_ready" : p.stage;
    db.prospects[idx] = p;
  } else if (body.stage) {
    p.stage = body.stage;
    if (body.stage === "draft_ready" && !p.draft) {
      const d = (await aiDraft(db, p)) ?? fallbackDraft(p);
      p.draft = { ...d, status: "pending" };
    }
    db.prospects[idx] = p;
  } else {
    // generic merge (edit draft etc.)
    if (body.draft) p.draft = { ...p.draft, ...body.draft };
    if (body.offerSummary) p.offerSummary = body.offerSummary;
    db.prospects[idx] = p;
  }

  await saveDB(db);
  return NextResponse.json({ prospect: db.prospects[idx] });
}
