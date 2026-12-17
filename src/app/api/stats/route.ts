import { NextResponse } from "next/server";
import { loadDB } from "@/lib/store";

export async function GET() {
  const db = await loadDB();

  const stageOrder = ["discovered", "researched", "contact_found", "email_verified", "draft_ready", "approved", "sent", "replied"];
  const byStage: Record<string, number> = {};
  for (const s of stageOrder) byStage[s] = 0;
  for (const p of db.prospects) byStage[p.stage] = (byStage[p.stage] || 0) + 1;

  // emails sent per day, last 14 days — real data only
  const now = new Date();
  const sentPerDay = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(now.getTime() - (13 - i) * 86400000);
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const dayEnd = dayStart + 86400000;
    const sent = db.outbox.filter(
      (e) => e.status === "sent" && e.scheduledAt && new Date(e.scheduledAt).getTime() >= dayStart && new Date(e.scheduledAt).getTime() < dayEnd
    ).length;
    return {
      date: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      sent,
    };
  });

  const sent = db.outbox.filter((e) => e.status === "sent").length;
  const replies = byStage.replied;

  const stats = {
    prospectsFound: db.prospects.length,
    emailsVerified: db.prospects.filter((p) => p.verification === "verified").length,
    draftsPending: db.prospects.filter((p) => p.draft?.status === "pending").length,
    repliesToday: db.outbox.filter((e) => e.replied && e.createdAt && new Date(e.createdAt).getTime() > Date.now() - 86400000).length,
    sentTotal: sent,
    replyRate: `${((replies / Math.max(sent, 1)) * 100).toFixed(1)}%`,
    activeMailboxes: db.mailboxes.length,
    aiConnected: db.aiProviders.some((a) => a.status === "connected"),
  };

  const funnel = [
    { stage: "Discovered", count: byStage.discovered },
    { stage: "Researched", count: byStage.researched },
    { stage: "Contact found", count: byStage.contact_found },
    { stage: "Email verified", count: byStage.email_verified },
    { stage: "Draft ready", count: byStage.draft_ready },
    { stage: "Approved", count: byStage.approved },
    { stage: "Sent", count: byStage.sent },
    { stage: "Replied", count: byStage.replied },
  ];

  // Top offers computed from real outbox subjects, real data only
  const groups: Record<string, { offer: string; sent: number; replies: number }> = {};
  for (const e of db.outbox) {
    if (e.status !== "sent") continue;
    const key = e.subject.slice(0, 40);
    const g = groups[key] ?? { offer: e.subject.slice(0, 60), sent: 0, replies: 0 };
    g.sent += 1;
    if (e.replied) g.replies += 1;
    groups[key] = g;
  }
  const topOffers = Object.values(groups)
    .sort((a, b) => b.replies - a.replies || b.sent - a.sent)
    .slice(0, 5)
    .map((g) => ({ offer: g.offer, industry: "—", sent: g.sent, replies: g.replies, rate: `${((g.replies / Math.max(g.sent, 1)) * 100).toFixed(1)}%` }));

  return NextResponse.json({ stats, sentPerDay, repliesByStage: funnel, topOffers });
}
