"use client";

import React, { useEffect, useState } from "react";
import { Send, Clock, CheckCircle2, MailOpen, MessageSquare, PauseCircle } from "lucide-react";
import { Card, Button, Badge } from "../ui";
import { useToast } from "../Toast";
import type { OutboxEmail } from "@/lib/types";

function StatusPill({ status }: { status: OutboxEmail["status"] }) {
  const map: Record<OutboxEmail["status"], { tone: "gray" | "green" | "amber" | "indigo"; label: string }> = {
    drafted: { tone: "gray", label: "Drafted" },
    approved: { tone: "amber", label: "Approved" },
    scheduled: { tone: "indigo", label: "Scheduled" },
    sent: { tone: "green", label: "Sent" },
  };
  const { tone, label } = map[status];
  return <Badge tone={tone}>{label}</Badge>;
}

export default function OutboxView({ query }: { query: string }) {
  const toast = useToast();
  const [emails, setEmails] = useState<OutboxEmail[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = async () => {
    const data = await fetch("/api/outbox").then((r) => r.json());
    setEmails(data.outbox);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const act = async (id: string, action: "send" | "pause") => {
    const res = await fetch("/api/outbox", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    const data = await res.json();
    setEmails((prev) => prev.map((e) => (e.id === id ? data.email : e)));
    toast(action === "send" ? `Email sent to ${data.email.toEmail}` : `Sending paused for ${data.email.company}`);
  };

  const q = (query || "").toLowerCase();
  const filtered = emails.filter(
    (e) => !q || e.company.toLowerCase().includes(q) || e.toEmail.toLowerCase().includes(q) || e.subject.toLowerCase().includes(q)
  );

  const counts = {
    scheduled: emails.filter((e) => e.status === "scheduled").length,
    approved: emails.filter((e) => e.status === "approved").length,
    sent: emails.filter((e) => e.status === "sent").length,
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Scheduled", value: counts.scheduled, icon: Clock },
          { label: "Approved, awaiting send", value: counts.approved, icon: PauseCircle },
          { label: "Sent", value: counts.sent, icon: Send },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="flex items-center gap-4 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#4F46E5]/10 text-[#4F46E5]">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xl font-semibold">{s.value}</p>
                <p className="text-xs text-gray-500">{s.label}</p>
              </div>
            </Card>
          );
        })}
      </div>

      <Card>
        {loading ? (
          <div className="space-y-3 p-6">{[...Array(4)].map((_, i) => <div key={i} className="h-16 animate-pulse rounded-lg bg-gray-100" />)}</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-gray-500">Nothing in the outbox yet. Approve a draft in Prospects to queue your first email.</p>
          </div>
        ) : (
          <div className="max-h-[600px] divide-y divide-[#E5E7EB] overflow-y-auto">
            {filtered.map((e) => (
              <div key={e.id}>
                <button
                  onClick={() => setExpanded(expanded === e.id ? null : e.id)}
                  className="flex w-full flex-wrap items-center gap-3 p-4 text-left transition-colors hover:bg-gray-50"
                  aria-expanded={expanded === e.id}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-[#0F172A]">{e.subject}</p>
                      <StatusPill status={e.status} />
                    </div>
                    <p className="mt-1 text-xs text-gray-500">
                      {e.toName} · {e.toEmail} · {e.company} · via {e.mailboxEmail}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-gray-400">
                    {e.opened && <span className="flex items-center gap-1 text-emerald-600"><MailOpen className="h-3.5 w-3.5" /> opened</span>}
                    {e.replied && <span className="flex items-center gap-1 text-emerald-600"><MessageSquare className="h-3.5 w-3.5" /> replied</span>}
                    <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />
                      {new Date(e.scheduledAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                    </span>
                  </div>
                </button>
                {expanded === e.id && (
                  <div className="border-t border-[#E5E7EB] bg-gray-50/50 px-4 py-4">
                    <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-gray-600">{e.body}</pre>
                    <div className="mt-4 flex flex-wrap gap-3">
                      {(e.status === "approved" || e.status === "scheduled") && (
                        <Button onClick={() => act(e.id, "send")}><Send className="h-4 w-4" /> Send now</Button>
                      )}
                      {e.status === "scheduled" && (
                        <Button variant="outline" onClick={() => act(e.id, "pause")}><PauseCircle className="h-4 w-4" /> Pause sending</Button>
                      )}
                      {e.status === "sent" && <Badge tone="green"><CheckCircle2 className="h-3 w-3" /> Delivered</Badge>}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
