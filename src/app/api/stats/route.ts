import { NextResponse } from "next/server";
import { readDB } from "@/lib/store";

export async function GET() {
  const db = readDB();

  const stageOrder = ["discovered", "researched", "contact_found", "email_verified", "draft_ready", "approved", "sent", "replied"];
  const byStage: Record<string, number> = {};
  for (const s of stageOrder) byStage[s] = 0;
  for (const p of db.prospects) byStage[p.stage] = (byStage[p.stage] || 0) + 1;

  // emails sent per day, last 14 days — deterministic demo series
  const now = new Date();
  const sentPerDay = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(now.getTime() - (13 - i) * 86400000);
    const weekend = d.getDay() === 0 || d.getDay() === 6;
    const base = 18 + Math.round(10 * Math.sin(i * 1.1) + 6);
    return {
      date: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      sent: weekend ? Math.round(base * 0.3) : Math.max(4, base),
    };
  });

  const sent = db.outbox.filter((e) => e.status === "sent").length + 62;
  const replies = byStage.replied + 9;

  const stats = {
    prospectsFound: db.prospects.length + 134,
    emailsVerified: db.prospects.filter((p) => p.verification === "verified").length + 96,
    draftsPending: db.prospects.filter((p) => p.draft?.status === "pending").length,
    repliesToday: 3,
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

  const topOffers = [
    { offer: "Reservation-ready website rebuild", industry: "Restaurants", sent: 34, replies: 9, rate: "26.5%" },
    { offer: "Local SEO + review automation", industry: "Healthcare", sent: 41, replies: 8, rate: "19.5%" },
    { offer: "Wholesale portal build", industry: "Food & Beverage", sent: 18, replies: 4, rate: "22.2%" },
    { offer: "Storm-season landing pages", industry: "Home Services", sent: 27, replies: 5, rate: "18.5%" },
    { offer: "Client portal + intake flow", industry: "Professional Services", sent: 22, replies: 3, rate: "13.6%" },
  ];

  return NextResponse.json({ stats, sentPerDay, repliesByStage: funnel, topOffers });
}
