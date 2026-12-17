"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Search, Building2, Mail, User, BadgeCheck, AlertTriangle, HelpCircle, XCircle,
  Sparkles, Check, X, RefreshCw, ChevronDown, Globe, MapPin,
} from "lucide-react";
import { Card, Button, Badge, Modal, Field, inputCls, Progress } from "../ui";
import { useToast } from "../Toast";
import type { Prospect, Stage, Verification } from "@/lib/types";

const STAGE_LIST: Stage[] = ["discovered", "researched", "contact_found", "email_verified", "draft_ready", "approved", "sent", "replied"];
const STAGE_LABELS: Record<Stage, string> = {
  discovered: "Discovered", researched: "Researched", contact_found: "Contact found", email_verified: "Email verified",
  draft_ready: "Draft ready", approved: "Approved", sent: "Sent", replied: "Replied",
};

function VerificationBadge({ v }: { v: Verification }) {
  const map = {
    verified: { tone: "green" as const, icon: BadgeCheck, label: "Verified" },
    risky: { tone: "amber" as const, icon: AlertTriangle, label: "Risky" },
    guess: { tone: "gray" as const, icon: HelpCircle, label: "Guess" },
    invalid: { tone: "red" as const, icon: XCircle, label: "Invalid" },
  };
  const { tone, icon: Icon, label } = map[v] ?? map.guess;
  return <Badge tone={tone}><Icon className="h-3 w-3" /> {label}</Badge>;
}

export default function ProspectsView({ query, onNavigate }: { query: string; onNavigate?: (v: string) => void }) {
  const toast = useToast();
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [stageFilter, setStageFilter] = useState<"all" | Stage>("all");
  const [localQuery, setLocalQuery] = useState("");
  const [selected, setSelected] = useState<Prospect | null>(null);
  const [loading, setLoading] = useState(true);
  const [finding, setFinding] = useState(false);
  const [draftEdit, setDraftEdit] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);

  const load = async () => {
    const data = await fetch("/api/prospects").then((r) => r.json());
    setProspects(data.prospects);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const q = (localQuery || query).toLowerCase();
  const filtered = useMemo(
    () =>
      prospects.filter(
        (p) =>
          (stageFilter === "all" || p.stage === stageFilter) &&
          (!q ||
            p.company.toLowerCase().includes(q) ||
            p.contactName.toLowerCase().includes(q) ||
            p.email.toLowerCase().includes(q) ||
            p.industry.toLowerCase().includes(q))
      ),
    [prospects, stageFilter, q]
  );

  const findNew = async () => {
    setFinding(true);
    try {
      const res = await fetch("/api/prospects", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Prospect discovery happens in Mission Chat");
        onNavigate?.("chat");
      } else {
        setProspects(data.all ?? data.prospects);
        toast(`${data.prospects?.length ?? 0} new prospects discovered`);
      }
    } catch {
      toast("Could not reach the server");
    } finally {
      setFinding(false);
    }
  };

  const patch = async (id: string, body: object, successMsg?: string) => {
    const res = await fetch(`/api/prospects/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    setProspects((prev) => prev.map((p) => (p.id === id ? data.prospect : p)));
    if (selected?.id === id) {
      setSelected(data.prospect);
      setDraftEdit(data.prospect.draft?.body ?? "");
    }
    if (successMsg) toast(successMsg);
  };

  const approve = async (p: Prospect) => {
    await patch(p.id, { action: "approve" }, `Approved — email to ${p.company} queued in Outbox`);
    // simulate sending shortly after
    setTimeout(() => {
      fetch("/api/outbox", { method: "GET" }).then(() => {});
    }, 500);
  };

  const reject = async (p: Prospect) => {
    await patch(p.id, { action: "reject" }, `Draft rejected for ${p.company}`);
  };

  const regenerate = async (p: Prospect) => {
    await patch(p.id, { action: "regenerate_draft" }, "New draft generated");
  };

  const advance = async (p: Prospect) => {
    await patch(p.id, { action: "advance" }, `${p.company} advanced to ${STAGE_LABELS[progress(p)] ?? "next stage"}`);
  };

  const openDetail = (p: Prospect) => {
    setSelected(p);
    setDraftEdit(p.draft?.body ?? "");
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={localQuery}
            onChange={(e) => setLocalQuery(e.target.value)}
            placeholder="Filter prospects…"
            aria-label="Filter prospects"
            className={`${inputCls} pl-9`}
          />
        </div>
        <div className="relative">
          <Button variant="outline" onClick={() => setFilterOpen((o) => !o)}>
            {stageFilter === "all" ? "All stages" : STAGE_LABELS[stageFilter]} <ChevronDown className="h-3.5 w-3.5" />
          </Button>
          {filterOpen && (
            <div className="absolute right-0 z-20 mt-2 w-48 rounded-lg border border-[#E5E7EB] bg-white py-1 shadow-lg">
              {(["all", ...STAGE_LIST] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => { setStageFilter(s as "all" | Stage); setFilterOpen(false); }}
                  className={`block w-full px-4 py-2 text-left text-sm hover:bg-gray-50 ${stageFilter === s ? "font-medium text-[#4F46E5]" : "text-gray-600"}`}
                >
                  {s === "all" ? "All stages" : STAGE_LABELS[s as Stage]}
                </button>
              ))}
            </div>
          )}
        </div>
        <Button onClick={findNew} disabled={finding}>
          <Search className="h-4 w-4" /> {finding ? "Searching…" : "Find new clients"}
        </Button>
      </div>

      {/* Stage chips */}
      <div className="flex flex-wrap gap-2">
        {STAGE_LIST.map((s) => {
          const count = prospects.filter((p) => p.stage === s).length;
          return (
            <button
              key={s}
              onClick={() => setStageFilter(stageFilter === s ? "all" : s)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                stageFilter === s ? "border-[#4F46E5] bg-[#4F46E5]/10 text-[#4F46E5]" : "border-[#E5E7EB] bg-white text-gray-500 hover:border-gray-300"
              }`}
            >
              {STAGE_LABELS[s]} · {count}
            </button>
          );
        })}
      </div>

      {/* Table */}
      <Card>
        {loading ? (
          <div className="space-y-3 p-6">
            {[...Array(6)].map((_, i) => <div key={i} className="h-14 animate-pulse rounded-lg bg-gray-100" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-gray-500">No prospects match this filter.</p>
            <Button onClick={findNew} className="mt-4">Find new clients</Button>
          </div>
        ) : (
          <div className="max-h-[600px] overflow-y-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="sticky top-0 bg-gray-50/95 backdrop-blur">
                <tr className="text-left text-xs uppercase tracking-wide text-gray-400">
                  <th className="px-4 py-3 font-medium">Company</th>
                  <th className="px-4 py-3 font-medium">Decision maker</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Stage</th>
                  <th className="px-4 py-3 font-medium">Score</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => openDetail(p)}
                    className="cursor-pointer border-t border-[#E5E7EB] transition-colors hover:bg-gray-50"
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#0F172A]">{p.company}</p>
                      <p className="text-xs text-gray-400">{p.industry} · {p.location}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-gray-700">{p.contactName}</p>
                      <p className="text-xs text-gray-400">{p.contactRole}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <span className="text-gray-600">{p.email}</span>
                        <VerificationBadge v={p.verification} />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={p.stage === "replied" ? "green" : p.stage === "draft_ready" || p.stage === "approved" ? "indigo" : "gray"}>
                        {STAGE_LABELS[p.stage]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-semibold ${p.score >= 80 ? "text-emerald-600" : p.score >= 70 ? "text-amber-600" : "text-gray-400"}`}>{p.score}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Detail modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.company ?? ""} wide>
        {selected && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-gray-500">
              <span className="flex items-center gap-1.5"><Building2 className="h-4 w-4" /> {selected.industry}</span>
              <span className="flex items-center gap-1.5"><Globe className="h-4 w-4" /> {selected.website}</span>
              <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4" /> {selected.location}</span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="p-4">
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">Decision maker</h4>
                <p className="flex items-center gap-2 text-sm font-medium"><User className="h-4 w-4 text-[#4F46E5]" /> {selected.contactName}</p>
                <p className="mt-1 text-sm text-gray-500">{selected.contactRole}</p>
                <div className="mt-3 flex items-center gap-2">
                  <Mail className="h-4 w-4 text-gray-400" />
                  <span className="text-sm text-gray-600">{selected.email}</span>
                </div>
                <div className="mt-2"><VerificationBadge v={selected.verification} /></div>
              </Card>
              <Card className="p-4">
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">Fit score</h4>
                <p className="text-2xl font-semibold">{selected.score}<span className="text-sm font-normal text-gray-400">/100</span></p>
                <div className="mt-3"><Progress value={selected.score} max={100} /></div>
                <h4 className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-gray-400">Stage</h4>
                <Badge tone={selected.stage === "replied" ? "green" : "indigo"}>{STAGE_LABELS[selected.stage]}</Badge>
                {!( ["replied", "sent"].includes(selected.stage)) && (
                  <Button variant="outline" className="mt-3 w-full" onClick={() => advance(selected)}>
                    Advance stage <RefreshCw className="h-3.5 w-3.5" />
                  </Button>
                )}
              </Card>
            </div>

            <Card className="p-4">
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">Research notes</h4>
              <p className="text-sm leading-relaxed text-gray-600">{selected.researchNotes}</p>
            </Card>

            <Card className="p-4">
              <h4 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400">Buying signals</h4>
              <div className="flex flex-wrap gap-2">
                {selected.signals.map((s) => (
                  <Badge key={s} tone="indigo"><Sparkles className="h-3 w-3" /> {s}</Badge>
                ))}
              </div>
              <p className="mt-4 rounded-lg bg-gray-50 p-3 text-sm leading-relaxed text-gray-600">
                <span className="font-medium text-[#0F172A]">Offer summary: </span>{selected.offerSummary}
              </p>
            </Card>

            <Card className="p-4">
              <div className="mb-3 flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-gray-400">AI-drafted email</h4>
                <Button variant="ghost" onClick={() => regenerate(selected)} className="text-xs">
                  <RefreshCw className="h-3 w-3" /> Regenerate
                </Button>
              </div>
              <input
                value={selected.draft?.subject ?? ""}
                onChange={(e) => {
                  const subject = e.target.value;
                  setSelected({ ...selected, draft: { ...(selected.draft ?? { body: "", status: "pending" as const }), subject, status: (selected.draft?.status ?? "pending") as "pending" } });
                }}
                className={`${inputCls} mb-3 font-medium`}
                placeholder="Subject"
                aria-label="Email subject"
              />
              <textarea
                value={draftEdit}
                onChange={(e) => setDraftEdit(e.target.value)}
                rows={10}
                className={`${inputCls} resize-none font-mono text-[13px] leading-relaxed`}
                aria-label="Email body"
              />
              <div className="mt-4 flex flex-wrap gap-3">
                <Button onClick={() => approve({ ...selected, draft: { subject: selected.draft?.subject ?? "", body: draftEdit, status: "pending" } })} disabled={!selected.draft}>
                  <Check className="h-4 w-4" /> Approve &amp; send
                </Button>
                <Button variant="outline" onClick={() => patch(selected.id, { draft: { subject: selected.draft?.subject ?? "", body: draftEdit, status: "pending" } }, "Draft saved")}>
                  Save edit
                </Button>
                <Button variant="danger" onClick={() => reject(selected)}><X className="h-4 w-4" /> Reject</Button>
              </div>
              {selected.draft?.status === "approved" && <p className="mt-3 text-xs font-medium text-emerald-600">Approved — this email is queued in the Outbox.</p>}
              {selected.draft?.status === "rejected" && <p className="mt-3 text-xs font-medium text-rose-600">Rejected — regenerate a draft to try a new angle.</p>}
            </Card>
          </div>
        )}
      </Modal>
    </div>
  );
}

function progress(p: Prospect): Stage {
  const idx = STAGE_LIST.indexOf(p.stage);
  return STAGE_LIST[Math.min(idx + 1, STAGE_LIST.length - 1)];
}
