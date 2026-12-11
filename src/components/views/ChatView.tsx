"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Bot, Send, User, CircleDashed, CircleCheck, CircleX, Ban, RefreshCw,
  Sparkles, Mail, BookOpen, Trash2, Loader2, Target, Globe, FileText, Inbox,
} from "lucide-react";
import { useToast } from "../Toast";
import type { ChatMessage, Mission } from "@/lib/types";

const SUGGESTIONS = [
  { icon: Target, label: "Run a full campaign", text: "Send to 300 rent car businesses in Miami — find them, research them, write the best offer and email them" },
  { icon: Globe, label: "Find prospects", text: "Find 50 dentists in London and research what they need" },
  { icon: FileText, label: "Write offers", text: "Draft personalized offers for 20 local gyms in Berlin" },
  { icon: Mail, label: "Connect accounts", text: "What do I need to connect before you can send real emails?" },
];

const STATUS_META: Record<Mission["status"], { color: string; label: string }> = {
  planning: { color: "bg-gray-400", label: "Planning" },
  running: { color: "bg-[#4F46E5] animate-pulse", label: "Running" },
  done: { color: "bg-emerald-500", label: "Done" },
  failed: { color: "bg-rose-500", label: "Failed" },
  blocked: { color: "bg-amber-500", label: "Blocked" },
};

function renderRich(text: string) {
  // supports **bold** and newlines
  return text.split("\n").map((line, i) => (
    <React.Fragment key={i}>
      {i > 0 && <br />}
      {line.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
        part.startsWith("**") && part.endsWith("**") ? <strong key={j}>{part.slice(2, -2)}</strong> : part
      )}
    </React.Fragment>
  ));
}

export default function ChatView({ onNavigate }: { onNavigate: (v: string) => void }) {
  const toast = useToast();
  const [missions, setMissions] = useState<Mission[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [running, setRunning] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const MAX = 3000;

  const load = useCallback(async () => {
    const data = await fetch("/api/missions").then((r) => r.json());
    setMissions(data.missions ?? []);
    if (!activeId && data.missions?.length) setActiveId(data.missions[0].id);
  }, [activeId]);

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadChat = useCallback(async (id: string) => {
    const data = await fetch(`/api/missions/${id}`).then((r) => r.json());
    setMessages(data.chat ?? []);
  }, []);

  useEffect(() => { if (activeId) loadChat(activeId); }, [activeId, loadChat]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, running]);

  // agent driver: keeps calling /step until the mission finishes
  const drive = useCallback(async (id: string) => {
    setRunning(true);
    try {
      for (let i = 0; i < 200; i++) {
        const data = await fetch(`/api/missions/${id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "step" }),
        }).then((r) => r.json());
        setMessages(data.chat ?? []);
        setMissions((prev) => prev.map((m) => (m.id === id ? data.mission : m)));
        if (data.finished || data.mission?.status === "done" || data.mission?.status === "failed") break;
        await new Promise((r) => setTimeout(r, 400));
      }
    } finally {
      setRunning(false);
      load();
    }
  }, [load]);

  const send = async () => {
    const text = input.trim();
    if (!text || sending) return;
    setSending(true);
    setInput("");
    try {
      if (activeId) {
        const data = await fetch(`/api/missions/${activeId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "message", text }),
        }).then((r) => r.json());
        setMessages(data.chat ?? []);
        setMissions((prev) => prev.map((m) => (m.id === activeId ? data.mission : m)));
        if (data.mission?.status === "running") drive(activeId);
      } else {
        const data = await fetch("/api/missions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ instruction: text }),
        }).then((r) => r.json());
        setActiveId(data.mission.id);
        setMessages(data.chat ?? []);
        setMissions((prev) => [data.mission, ...prev]);
        drive(data.mission.id);
      }
    } catch {
      toast("Could not reach the mission agent", "error");
    } finally {
      setSending(false);
    }
  };

  const retry = async () => {
    if (!activeId) return;
    const data = await fetch(`/api/missions/${activeId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "message", text: "retry" }),
    }).then((r) => r.json());
    setMessages(data.chat ?? []);
    drive(activeId);
  };

  const deleteMission = async (id: string) => {
    await fetch(`/api/missions/${id}`, { method: "DELETE" });
    if (activeId === id) { setActiveId(null); setMessages([]); }
    load();
    toast("Mission deleted", "info");
  };

  const active = missions.find((m) => m.id === activeId) ?? null;
  const stepIcon = (s: string) =>
    s === "done" ? <CircleCheck className="h-3.5 w-3.5 text-emerald-500" />
    : s === "failed" ? <CircleX className="h-3.5 w-3.5 text-rose-500" />
    : s === "skipped" ? <Ban className="h-3.5 w-3.5 text-gray-400" />
    : s === "running" ? <Loader2 className="h-3.5 w-3.5 animate-spin text-[#4F46E5]" />
    : <CircleDashed className="h-3.5 w-3.5 text-gray-300" />;

  return (
    <div className="flex gap-6">
      {/* Chat column */}
      <div className="flex min-w-0 flex-1 flex-col rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-6 py-4">
          <h2 className="text-sm font-semibold">Mission Chat</h2>
          {active && (
            <div className="flex items-center gap-2">
              <button onClick={retry} className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs text-gray-600 hover:bg-gray-50">
                <RefreshCw className="h-3.5 w-3.5" /> Retry / resume
              </button>
              <button onClick={() => deleteMission(active.id)} className="rounded-lg border border-[#E5E7EB] p-1.5 text-gray-400 hover:bg-gray-50 hover:text-rose-500" aria-label="Delete mission">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Messages / welcome */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-8" style={{ maxHeight: 560 }}>
          {!active ? (
            <div className="mx-auto max-w-xl text-center">
              <h2 className="text-3xl font-bold tracking-tight">Welcome to Sellbird</h2>
              <p className="mt-3 text-sm text-gray-500">
                Give me a mission and I&apos;ll do the rest — find the businesses, research them, find the right contact,
                verify their email domain, write the best offer and send it from your connected mailbox.
              </p>
              <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s.label}
                    onClick={() => { setInput(s.text); }}
                    className="group flex items-center gap-3 rounded-xl border border-[#E5E7EB] px-4 py-3.5 text-left transition-colors hover:border-[#4F46E5]/40 hover:bg-[#4F46E5]/5"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#4F46E5]/10 text-[#4F46E5]">
                      <s.icon className="h-4.5 w-4.5" />
                    </span>
                    <span className="text-sm font-medium">{s.label}</span>
                    <Send className="ml-auto h-3.5 w-3.5 text-gray-300 group-hover:text-[#4F46E5]" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {messages.filter((c) => c.missionId === active.id || c.missionId === null).map((c) => (
                <div key={c.id} className={`flex gap-3 ${c.role === "user" ? "justify-end" : ""}`}>
                  {c.role !== "user" && (
                    <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${c.role === "system" ? "bg-amber-50 text-amber-600" : "bg-[#4F46E5]/10 text-[#4F46E5]"}`}>
                      <Bot className="h-4 w-4" />
                    </span>
                  )}
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      c.role === "user"
                        ? "rounded-br-sm bg-[#4F46E5] text-white"
                        : c.role === "system"
                          ? "rounded-bl-sm border border-amber-200 bg-amber-50 text-[#0F172A]"
                          : "rounded-bl-sm border border-[#E5E7EB] bg-white text-[#0F172A]"
                    }`}
                  >
                    {renderRich(c.text)}
                  </div>
                  {c.role === "user" && (
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500">
                      <User className="h-4 w-4" />
                    </span>
                  )}
                </div>
              ))}
              {running && (
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> agent working…
                </div>
              )}
              {active && (
                <div className="rounded-xl border border-[#E5E7EB] bg-gray-50 p-4">
                  <p className="text-xs font-semibold text-gray-500">MISSION PROGRESS — {STATUS_META[active.status].label.toUpperCase()}</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {active.steps.map((s) => (
                      <div key={s.id} className="flex items-center gap-2 text-xs text-gray-600">
                        {stepIcon(s.status)}
                        <span className={s.status === "done" ? "text-gray-400 line-through" : ""}>{s.label}</span>
                        {s.detail && <span className="ml-auto text-gray-400">{s.detail}</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Composer */}
        <div className="border-t border-[#E5E7EB] p-4">
          <div className="rounded-2xl border border-[#4F46E5]/40 p-2 shadow-sm focus-within:border-[#4F46E5]">
            <div className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value.slice(0, MAX))}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                placeholder={active ? "Message the agent on this mission…" : "Give me a mission — e.g. send to 300 rent car businesses in Miami"}
                rows={2}
                className="max-h-32 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm placeholder:text-gray-400 focus:outline-none"
              />
              <button
                onClick={send}
                disabled={!input.trim() || sending}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#4F46E5] transition-colors hover:bg-[#4F46E5]/10 disabled:text-gray-300"
                aria-label="Send"
              >
                {sending ? <Loader2 className="h-4.5 w-4.5 animate-spin" /> : <Send className="h-4.5 w-4.5" />}
              </button>
            </div>
            <div className="flex items-center gap-1 border-t border-[#E5E7EB] px-1 pt-2 text-xs text-gray-400">
              <button onClick={() => onNavigate("ai")} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 hover:bg-gray-50 hover:text-[#4F46E5]"><Sparkles className="h-3.5 w-3.5" /> Connect AI</button>
              <span className="text-gray-200">|</span>
              <button onClick={() => onNavigate("mailboxes")} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 hover:bg-gray-50 hover:text-[#4F46E5]"><Mail className="h-3.5 w-3.5" /> Connect Mailbox</button>
              <span className="text-gray-200">|</span>
              <button onClick={() => onNavigate("guide")} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 hover:bg-gray-50 hover:text-[#4F46E5]"><BookOpen className="h-3.5 w-3.5" /> How it works</button>
              <span className="ml-auto">{input.length} / {MAX}</span>
            </div>
          </div>
          <p className="mt-2 text-center text-[11px] text-gray-400">
            The agent uses your connected AI provider and mailbox. Nothing is sent without a real connected account.
          </p>
        </div>
      </div>

      {/* Right rail: missions */}
      <aside className="hidden w-72 shrink-0 flex-col rounded-2xl border border-[#E5E7EB] bg-white shadow-sm xl:flex">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-4 py-3.5">
          <h3 className="text-sm font-semibold">Missions ({missions.length})</h3>
          <Inbox className="h-4 w-4 text-gray-400" />
        </div>
        <div className="flex-1 space-y-2 overflow-y-auto p-3">
          {missions.length === 0 && (
            <p className="px-2 py-6 text-center text-xs text-gray-400">No missions yet. Type one in the chat.</p>
          )}
          {missions.map((m) => (
            <button
              key={m.id}
              onClick={() => setActiveId(m.id)}
              className={`w-full rounded-xl border p-3 text-left transition-colors ${
                activeId === m.id ? "border-[#4F46E5]/40 bg-[#4F46E5]/5" : "border-[#E5E7EB] hover:bg-gray-50"
              }`}
            >
              <div className="flex items-center gap-2">
                <span className={`h-2 w-2 shrink-0 rounded-full ${STATUS_META[m.status].color}`} />
                <span className="truncate text-sm font-medium">{m.title}</span>
              </div>
              <p className="mt-1.5 text-xs text-gray-500">
                {m.stats.discovered}/{m.plan.count} found · {m.stats.sent} sent
              </p>
              <p className="mt-1 text-[11px] text-gray-400">{STATUS_META[m.status].label} · {new Date(m.createdAt).toLocaleDateString()}</p>
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}
