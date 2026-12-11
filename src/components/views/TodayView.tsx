"use client";

import React, { useEffect, useState } from "react";
import { Users, ShieldCheck, FileEdit, MessageSquare, Search, ArrowRight, Clock, Zap } from "lucide-react";
import { Card, Button, Badge } from "../ui";
import { useToast } from "../Toast";
import type { ViewId } from "../Dashboard";
import type { Prospect } from "@/lib/types";

interface Stats {
  prospectsFound: number;
  emailsVerified: number;
  draftsPending: number;
  repliesToday: number;
}

export default function TodayView({ onNavigate }: { onNavigate: (v: ViewId) => void }) {
  const toast = useToast();
  const [stats, setStats] = useState<Stats | null>(null);
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [activity, setActivity] = useState<{ id: string; text: string; at: string; kind: string }[]>([]);
  const [finding, setFinding] = useState(false);

  const load = async () => {
    const [s, p] = await Promise.all([fetch("/api/stats").then((r) => r.json()), fetch("/api/prospects").then((r) => r.json())]);
    setStats(s.stats);
    setProspects(p.prospects);
    setActivity(s.activity ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const findClients = async () => {
    setFinding(true);
    const res = await fetch("/api/prospects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const data = await res.json();
    setFinding(false);
    toast(`${data.prospects.length} new clients found and added to your pipeline`);
    await load();
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const pending = prospects.filter((p) => p.draft?.status === "pending").length;
  const drafts = prospects.filter((p) => p.stage === "draft_ready" || p.stage === "approved").slice(0, 4);
  const suggested = [
    ...(pending > 0 ? [{ icon: FileEdit, text: `${pending} drafts waiting for your approval`, action: "Review drafts", view: "prospects" as ViewId }] : []),
    { icon: ShieldCheck, text: "2 mailboxes warming — outreach@riveramail.com hits full limit in 3 days", action: "Check mailboxes", view: "mailboxes" as ViewId },
    { icon: Zap, text: "No AI provider connected — connect one for sharper drafts", action: "Connect AI", view: "ai" as ViewId },
    { icon: Users, text: "3 prospects stuck in Research for over a week", action: "Work pipeline", view: "prospects" as ViewId },
  ];

  const kpis = [
    { label: "Prospects found", value: stats?.prospectsFound ?? "—", icon: Users, sub: "+5 this week" },
    { label: "Emails verified", value: stats?.emailsVerified ?? "—", icon: ShieldCheck, sub: "89% verified rate" },
    { label: "Drafts pending approval", value: stats?.draftsPending ?? "—", icon: FileEdit, sub: pending > 0 ? "Needs your review" : "All caught up" },
    { label: "Replies today", value: stats?.repliesToday ?? "—", icon: MessageSquare, sub: "1 hot lead" },
  ];

  return (
    <div className="space-y-6">
      <Card className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold">{greeting}, Alex</h2>
          <p className="mt-1 text-sm text-gray-500">Here&apos;s your outreach briefing for today. 3 replies came in — one is a hot lead.</p>
        </div>
        <Button onClick={findClients} disabled={finding} className="shrink-0">
          <Search className="h-4 w-4" />
          {finding ? "Searching…" : "Find new clients"}
        </Button>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Card key={k.label} className="p-5 transition-shadow hover:shadow-md">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#4F46E5]/10 text-[#4F46E5]">
                <Icon className="h-4 w-4" />
              </span>
              <p className="mt-4 text-2xl font-semibold tracking-tight">{k.value}</p>
              <p className="mt-1 text-sm text-gray-500">{k.label}</p>
              <p className="mt-2 text-xs font-medium text-emerald-600">{k.sub}</p>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="p-6 lg:col-span-3">
          <h3 className="text-sm font-semibold">Suggested actions</h3>
          <ul className="mt-4 space-y-3">
            {suggested.map((s, i) => {
              const Icon = s.icon;
              return (
                <li key={i} className="flex items-center gap-3 rounded-lg border border-[#E5E7EB] p-4 transition-colors hover:bg-gray-50">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-[#4F46E5]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <p className="min-w-0 flex-1 truncate text-sm">{s.text}</p>
                  <Button variant="outline" onClick={() => onNavigate(s.view)} className="shrink-0 min-h-[36px] px-3 py-1.5 text-xs">
                    {s.action} <ArrowRight className="h-3 w-3" />
                  </Button>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="max-h-96 overflow-y-auto p-6 lg:col-span-2">
          <h3 className="text-sm font-semibold">Recent activity</h3>
          <ul className="mt-4 space-y-4">
            {activity.length === 0 && (
              <>
                <li className="flex gap-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#4F46E5]" />
                  <div>
                    <p className="text-sm">Meridian Auto Care replied to your outreach email</p>
                    <p className="mt-0.5 text-xs text-gray-400">40 minutes ago</p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gray-300" />
                  <div>
                    <p className="text-sm">8 emails sent via outreach@riveramail.com</p>
                    <p className="mt-0.5 text-xs text-gray-400">3 hours ago</p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gray-300" />
                  <div>
                    <p className="text-sm">5 new prospects discovered in Home Services (Denver)</p>
                    <p className="mt-0.5 text-xs text-gray-400">5 hours ago</p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gray-300" />
                  <div>
                    <p className="text-sm">Draft ready for Harbor &amp; Vine — awaiting approval</p>
                    <p className="mt-0.5 text-xs text-gray-400">7 hours ago</p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gray-300" />
                  <div>
                    <p className="text-sm">alex.rivera@gmail.com reached warmup milestone: 94 health score</p>
                    <p className="mt-0.5 text-xs text-gray-400">9 hours ago</p>
                  </div>
                </li>
              </>
            )}
            {activity.map((a) => (
              <li key={a.id} className="flex gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#4F46E5]" />
                <div>
                  <p className="text-sm">{a.text}</p>
                  <p className="mt-0.5 text-xs text-gray-400">{new Date(a.at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold">Drafts moving through the pipeline</h3>
          <Button variant="ghost" onClick={() => onNavigate("prospects")} className="text-xs">
            View all <ArrowRight className="h-3 w-3" />
          </Button>
        </div>
        <div className="space-y-3">
          {drafts.map((p) => (
            <button
              key={p.id}
              onClick={() => onNavigate("prospects")}
              className="flex w-full flex-wrap items-center gap-3 rounded-lg border border-[#E5E7EB] p-4 text-left transition-colors hover:bg-gray-50"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{p.company}</p>
                <p className="mt-0.5 truncate text-xs text-gray-500">{p.contactName} · {p.contactRole}</p>
              </div>
              {p.draft?.status === "approved" ? <Badge tone="green">Approved</Badge> : <Badge tone="indigo">Draft ready</Badge>}
              <span className="flex items-center gap-1 text-xs text-gray-400"><Clock className="h-3 w-3" /> score {p.score}</span>
            </button>
          ))}
          {drafts.length === 0 && (
            <div className="rounded-lg border border-dashed border-[#E5E7EB] p-8 text-center">
              <p className="text-sm text-gray-500">No drafts in the pipeline yet.</p>
              <Button onClick={findClients} className="mt-4">Find new clients</Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
