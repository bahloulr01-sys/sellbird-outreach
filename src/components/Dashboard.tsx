"use client";

import React, { useState } from "react";
import {
  LayoutDashboard, Users, Send, Mail, Sparkles, BarChart3, Search, Plus, Menu, X, Bird, Bot, BookOpen, LogOut, HardDrive, AlertTriangle, CheckCircle2,
} from "lucide-react";
import { ToastProvider } from "./Toast";
import TodayView from "./views/TodayView";
import ProspectsView from "./views/ProspectsView";
import OutboxView from "./views/OutboxView";
import MailboxesView from "./views/MailboxesView";
import AISettingsView from "./views/AISettingsView";
import NumbersView from "./views/NumbersView";
import ChatView from "./views/ChatView";
import GuideView from "./views/GuideView";

export type ViewId = "chat" | "today" | "prospects" | "outbox" | "mailboxes" | "ai" | "numbers" | "guide";

const NAV: { id: ViewId; label: string; icon: React.ElementType }[] = [
  { id: "chat", label: "Mission Chat", icon: Bot },
  { id: "today", label: "Today", icon: LayoutDashboard },
  { id: "prospects", label: "Prospects", icon: Users },
  { id: "outbox", label: "Outbox", icon: Send },
  { id: "mailboxes", label: "Mailboxes", icon: Mail },
  { id: "ai", label: "AI Settings", icon: Sparkles },
  { id: "numbers", label: "Numbers", icon: BarChart3 },
  { id: "guide", label: "Guide", icon: BookOpen },
];

type StorageState = { mode: "blob" | "tmp" | "file"; persistent: boolean; onVercel: boolean; blobConnected: boolean } | null;

export default function Dashboard() {
  const [view, setView] = useState<ViewId>("chat");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [storage, setStorage] = useState<StorageState>(null);

  React.useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setAccountEmail(d.email ?? null))
      .catch(() => {});
    fetch("/api/storage")
      .then((r) => r.json())
      .then(setStorage)
      .catch(() => {});
  }, []);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  };

  const setViewAndClose = (v: ViewId) => {
    setView(v);
    setSidebarOpen(false);
  };

  const current = NAV.find((n) => n.id === view)!;

  return (
    <ToastProvider>
      <div className="min-h-screen bg-white text-[#0F172A]">
        <div className="flex min-h-screen">
          {/* Sidebar */}
          <aside
            className={`fixed inset-y-0 left-0 z-40 w-64 shrink-0 border-r border-[#E5E7EB] bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
              sidebarOpen ? "translate-x-0" : "-translate-x-full"
            }`}
            aria-label="Sidebar navigation"
          >
            <div className="flex h-16 items-center justify-between border-b border-[#E5E7EB] px-6">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4F46E5] text-white">
                  <Bird className="h-4.5 w-4.5" />
                </span>
                <span className="text-[15px] font-semibold tracking-tight">Sellbird</span>
              </div>
              <button className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 lg:hidden" onClick={() => setSidebarOpen(false)} aria-label="Close menu">
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex flex-col gap-1 p-3">
              {NAV.map((item) => {
                const Icon = item.icon;
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setViewAndClose(item.id)}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors duration-150 ${
                      active ? "bg-[#4F46E5]/10 text-[#4F46E5]" : "text-gray-600 hover:bg-gray-50 hover:text-[#0F172A]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
            <div className="absolute bottom-6 left-3 right-3 rounded-xl border border-[#E5E7EB] bg-gray-50 p-4">
              <p className="text-xs font-semibold text-[#0F172A]">Signed in</p>
              <p className="mt-0.5 truncate text-xs text-gray-500">{accountEmail ?? "…"}</p>
              <button
                onClick={logout}
                className="mt-2.5 inline-flex min-h-[36px] w-full items-center justify-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50 hover:text-rose-600"
              >
                <LogOut className="h-3.5 w-3.5" /> Log out
              </button>
            </div>
          </aside>

          {sidebarOpen && <div className="fixed inset-0 z-30 bg-[#0F172A]/20 lg:hidden" onClick={() => setSidebarOpen(false)} />}

          {/* Main */}
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-[#E5E7EB] bg-white/90 px-4 backdrop-blur sm:px-6">
              <button className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 lg:hidden" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
                <Menu className="h-5 w-5" />
              </button>
              <div className="relative w-full max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search companies, contacts, emails…"
                  aria-label="Search"
                  className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white pl-9 pr-3 text-sm placeholder:text-gray-400 focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15"
                />
              </div>
              <div className="ml-auto flex items-center gap-3">
                <button
                  onClick={() => setViewAndClose("prospects")}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#4F46E5] px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#4338CA]"
                >
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline">New Campaign</span>
                </button>
              </div>
            </header>

            {storage && !storage.persistent && (
              <div className="border-b border-amber-200 bg-amber-50 px-4 py-3 sm:px-6" role="status">
                <div className="mx-auto flex max-w-6xl items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />
                  <p className="text-xs leading-relaxed text-amber-800">
                    <span className="font-semibold">Ephemeral storage active.</span> The app works, but data resets when the server restarts until persistent storage is connected.
                    Fix it in 30 seconds: Vercel Dashboard → this project → <span className="font-semibold">Storage</span> → create a <span className="font-semibold">Blob</span> store and connect it. Then redeploy — everything (account, prospects, sent emails, AI keys) becomes permanent and encrypted.
                  </p>
                </div>
              </div>
            )}
            {storage?.mode === "blob" && (
              <div className="border-b border-emerald-200 bg-emerald-50 px-4 py-2 sm:px-6" role="status">
                <div className="mx-auto flex max-w-6xl items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden />
                  <p className="text-xs text-emerald-700">Persistent encrypted storage active (Vercel Blob) — your data survives restarts.</p>
                </div>
              </div>
            )}

            <main className="flex-1 p-4 sm:p-6 lg:p-8" key={view}>
              <div className="fade-in mx-auto max-w-6xl">
                <h1 className="mb-6 flex items-center gap-2 text-xl font-semibold tracking-tight sm:text-2xl">
                  {current.label}
                  {storage && (
                    <span
                      className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium"
                      title={
                        storage.mode === "blob"
                          ? "Data is stored persistently in Vercel Blob (encrypted at rest)"
                          : storage.mode === "file"
                            ? "Data is stored on the local filesystem"
                            : "Temporary serverless storage — connect Vercel Blob for persistence"
                      }
                    >
                      <HardDrive className="h-3 w-3" />
                      {storage.mode === "blob" ? "Persistent" : storage.mode === "file" ? "Local file" : "Ephemeral"}
                    </span>
                  )}
                </h1>
                {view === "chat" && <ChatView onNavigate={(v) => setViewAndClose(v as ViewId)} />}
                {view === "today" && <TodayView onNavigate={setViewAndClose} />}
                {view === "prospects" && <ProspectsView query={query} onNavigate={setViewAndClose} />}
                {view === "outbox" && <OutboxView query={query} />}
                {view === "mailboxes" && <MailboxesView />}
                {view === "ai" && <AISettingsView />}
                {view === "numbers" && <NumbersView />}
                {view === "guide" && <GuideView />}
              </div>
            </main>

            <footer className="mt-auto border-t border-[#E5E7EB] px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <p className="text-center text-xs text-gray-400">Sellbird — Find clients, understand them, and send them the best offer.</p>
            </footer>
          </div>
        </div>
      </div>
    </ToastProvider>
  );
}
