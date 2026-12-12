"use client";

import React, { useState } from "react";
import {
  Target, Globe, FileText, Mail, Sparkles, BarChart3, Bot, BookOpen,
  Users, Send, ShieldCheck, Database, Trash2, AlertTriangle, CheckCircle2,
} from "lucide-react";
import { Card, Badge, Button } from "../ui";
import { useToast } from "../Toast";

const FUNCTIONS = [
  {
    icon: Bot, title: "Mission Chat", badge: "Your command center",
    what: "Type what you want in plain language — e.g. “Send to 300 rent car businesses in Miami” — and the agent builds a plan and executes it automatically, batch by batch.",
    how: ["Open Mission Chat (it's the default page).", "Type your mission: industry + city + how many businesses + what to do.", "Watch the progress panel: Discover → Research → Contacts → Verify → Draft → Queue → Send.", "If a mission is Blocked or Failed, fix what it asks for, then press Retry / resume or type “retry”."],
  },
  {
    icon: Users, title: "Prospects",
    what: "Every business the agent finds lives here, with its research notes, contact, email verification status, score and pipeline stage.",
    how: ["Each row moves through 8 stages: Discovered → Researched → Contact found → Email verified → Draft ready → Approved → Sent → Replied.", "Open a prospect to read the AI research and the draft email.", "Approve or reject drafts yourself, or let missions auto-queue them.", "Rejected or invalid-domain prospects are skipped automatically when sending."],
  },
  {
    icon: Send, title: "Outbox",
    what: "All emails the agent wrote and queued, with their status: drafted → scheduled → sent, plus open/reply tracking.",
    how: ["Missions queue emails here automatically before sending.", "Anything that fails to send stays here so nothing is lost.", "Use it to audit exactly what was sent to whom, from which mailbox."],
  },
  {
    icon: Sparkles, title: "AI Settings",
    what: "Connect your own AI provider — this is the agent's brain. All research, planning and email writing runs through it.",
    how: ["Pick a provider: OpenAI, Anthropic, Google Gemini, or any OpenAI-compatible endpoint (OpenRouter, vLLM…).", "Paste your API key, choose a model, press Test connection — this makes a real API call.", "Set the writing style: tone, language, signature and your offer template. Every draft follows these rules.", "Your key is stored in the app's local data store and only used for calls made by your agent."],
  },
  {
    icon: Mail, title: "Mailboxes",
    what: "Connect the real sending account. Without a mailbox with SMTP credentials, the agent queues emails but cannot physically send.",
    how: ["Connect Gmail: enter your address + a Google App Password (create one at myaccount.google.com/apppasswords). Sellbird uses Gmail's SMTP server (smtp.gmail.com) with it.", "Or add any SMTP account: host, port, username, password — your provider's docs list these.", "Set a daily limit per mailbox (keep it under 50 to protect deliverability).", "Press Test to verify the credentials with a real SMTP handshake before running a sending mission."],
  },
  {
    icon: BarChart3, title: "Numbers",
    what: "Dashboard metrics: how many prospects found, emails sent, replies, and mailbox health across the account.",
    how: ["Everything updates as missions run.", "Use it to see whether your mission volume is converting into replies."],
  },
  {
    icon: ShieldCheck, title: "Email verification (real, not fake)",
    what: "Before writing drafts, the agent performs a real DNS MX lookup on each company's domain to confirm the domain can actually receive email.",
    how: ["Domains with mail servers → verified / risky.", "Domains without → invalid, and those prospects are never emailed.", "This is a real technical check — but an MX record confirms the domain can receive mail, not that the specific mailbox exists."],
  },
];

export default function GuideView() {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);

  const resetDemo = async () => {
    await fetch("/api/reset", { method: "POST" });
    setConfirming(false);
    toast("Data cleared — connect your accounts and run a real mission", "success");
  };

  return (
    <div className="space-y-8">
      <Card className="p-6">
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#4F46E5]/10 text-[#4F46E5]">
            <BookOpen className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-semibold">How Sellbird works</h2>
            <p className="mt-1 max-w-2xl text-sm text-gray-500">
              Sellbird is a mission-driven outreach agent. You describe the outcome; the agent runs the whole pipeline:
              find businesses → understand them → find the right contact → verify their email → write the best offer → send it.
              For <strong>real results</strong> connect two things: an <strong>AI provider</strong> (the brain) and a <strong>mailbox with SMTP credentials</strong> (the hands).
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge tone="indigo"><Sparkles className="h-3 w-3" /> 1. Connect AI</Badge>
              <Badge tone="indigo"><Mail className="h-3 w-3" /> 2. Connect mailbox</Badge>
              <Badge tone="green"><Bot className="h-3 w-3" /> 3. Give it a mission</Badge>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-5 md:grid-cols-2">
        {FUNCTIONS.map((f) => (
          <Card key={f.title} className="p-6 transition-shadow hover:shadow-md">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#4F46E5]/10 text-[#4F46E5]">
                <f.icon className="h-4.5 w-4.5" />
              </span>
              <h3 className="font-semibold">{f.title}</h3>
            </div>
            <p className="mt-3 text-sm text-gray-600">{f.what}</p>
            <ul className="mt-4 space-y-2">
              {f.how.map((h, i) => (
                <li key={i} className="flex gap-2 text-sm text-gray-500">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </Card>
        ))}

        <Card className="p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Database className="h-4.5 w-4.5" />
            </span>
            <h3 className="font-semibold">Real data, from the start</h3>
          </div>
          <p className="mt-3 text-sm text-gray-600">
            Sellbird starts completely clean — no fake prospects, no sample emails. Everything you see is produced by
            your connected AI and mailbox. Want to wipe prospects, missions and emails created so far and start over?
          </p>
          {!confirming ? (
            <Button variant="outline" onClick={() => setConfirming(true)} className="mt-4">
              <Trash2 className="h-4 w-4" /> Clear data
            </Button>
          ) : (
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
              <p className="flex items-center gap-2 text-sm font-medium text-[#0F172A]">
                <AlertTriangle className="h-4 w-4 text-amber-500" /> Delete all prospects, emails and missions?
              </p>
              <p className="mt-1 text-xs text-gray-500">Your connected AI providers and mailboxes are kept.</p>
              <div className="mt-3 flex gap-2">
                <Button variant="danger" onClick={resetDemo} className="flex-1">Yes, clear it</Button>
                <Button variant="outline" onClick={() => setConfirming(false)} className="flex-1">Cancel</Button>
              </div>
            </div>
          )}
        </Card>

        <Card className="border-amber-200 bg-amber-50/50 p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
              <Target className="h-4.5 w-4.5" />
            </span>
            <h3 className="font-semibold">Good to know</h3>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-gray-600">
            <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" /> AI-discovered leads come from your AI model — treat them as a starting list and verify before large sends.</li>
            <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" /> Gmail App Passwords require 2-Step Verification on your Google account.</li>
            <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" /> Respect anti-spam law (CAN-SPAM/GDPR): identify yourself, include an opt-out, and don&apos;t email people who asked you not to.</li>
            <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" /> Large missions run batch by batch (8 at a time) so nothing times out — big missions just take a few minutes.</li>
            <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" /> Set <strong>AUTH_EMAIL</strong> and <strong>AUTH_PASSWORD</strong> environment variables in Vercel for permanent login credentials (recommended on serverless).</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
