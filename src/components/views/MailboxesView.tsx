"use client";

import React, { useEffect, useState } from "react";
import { Mail, MailOpen, Plus, Unplug, Settings2, ShieldCheck, Thermometer, Server, Lock, KeyRound } from "lucide-react";
import { Card, Button, Badge, Modal, Field, inputCls, Progress } from "../ui";
import { useToast } from "../Toast";
import type { Mailbox } from "@/lib/types";

export default function MailboxesView() {
  const toast = useToast();
  const [mailboxes, setMailboxes] = useState<Mailbox[]>([]);
  const [loading, setLoading] = useState(true);
  const [connectOpen, setConnectOpen] = useState(false);
  const [smtpOpen, setSmtpOpen] = useState(false);
  const [limitOpen, setLimitOpen] = useState<Mailbox | null>(null);
  const [newLimit, setNewLimit] = useState(40);
  const [oauthEmail, setOauthEmail] = useState("");
  const [oauthStep, setOauthStep] = useState<"email" | "scopes">("email");
  const [appPass, setAppPass] = useState("");
  const [smtpForm, setSmtpForm] = useState({ host: "", port: "587", user: "", pass: "" });

  const load = async () => {
    const data = await fetch("/api/mailboxes").then((r) => r.json());
    setMailboxes(data.mailboxes);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const connect = async () => {
    const res = await fetch("/api/mailboxes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: oauthEmail || "new.mailbox@gmail.com",
        type: "gmail",
        dailyLimit: 40,
        smtp: appPass ? { host: "smtp.gmail.com", port: 587, user: oauthEmail, pass: appPass } : undefined,
      }),
    });
    const data = await res.json();
    setMailboxes((prev) => [...prev, data.mailbox]);
    setConnectOpen(false);
    setOauthEmail("");
    setOauthStep("email");
    setAppPass("");
    toast(
      data.mailbox.smtp
        ? `${data.mailbox.email} connected with real SMTP credentials — the agent can now send from it`
        : `${data.mailbox.email} added — add an App Password to make sending real`,
      data.mailbox.smtp ? "success" : "info"
    );
  };

  const addSmtp = async () => {
    if (!smtpForm.host || !smtpForm.user) {
      toast("Host and username are required", "error");
      return;
    }
    const res = await fetch("/api/mailboxes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: smtpForm.user,
        type: "smtp",
        dailyLimit: 30,
        smtp: { host: smtpForm.host, port: Number(smtpForm.port) || 587, user: smtpForm.user, pass: smtpForm.pass },
      }),
    });
    const data = await res.json();
    setMailboxes((prev) => [...prev, data.mailbox]);
    setSmtpOpen(false);
    setSmtpForm({ host: "", port: "587", user: "", pass: "" });
    toast(`SMTP account ${data.mailbox.email} added with real credentials`);
  };

  const testCreds = async (mb: Mailbox) => {
    toast(`Testing SMTP handshake for ${mb.email}…`, "info");
    const data = await fetch("/api/mailboxes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "verify", id: mb.id }),
    }).then((r) => r.json());
    toast(data.ok ? `Real SMTP connection verified for ${mb.email}` : `SMTP test failed: ${data.error}`, data.ok ? "success" : "error");
  };

  const disconnect = async (mb: Mailbox) => {
    await fetch(`/api/mailboxes/${mb.id}`, { method: "DELETE" });
    setMailboxes((prev) => prev.filter((m) => m.id !== mb.id));
    toast(`${mb.email} disconnected`, "info");
  };

  const saveLimit = async () => {
    if (!limitOpen) return;
    const res = await fetch(`/api/mailboxes/${limitOpen.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dailyLimit: newLimit }),
    });
    const data = await res.json();
    setMailboxes((prev) => prev.map((m) => (m.id === data.mailbox.id ? data.mailbox : m)));
    setLimitOpen(null);
    toast(`Daily limit for ${data.mailbox.email} set to ${data.mailbox.dailyLimit}`);
  };

  const warmupBadge = (s: Mailbox["warmupStatus"]) =>
    s === "ready" ? <Badge tone="green"><ShieldCheck className="h-3 w-3" /> Warm</Badge>
    : s === "paused" ? <Badge tone="gray">Paused</Badge>
    : <Badge tone="amber"><Thermometer className="h-3 w-3" /> Warming up</Badge>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => { setConnectOpen(true); setOauthStep("email"); }}><Plus className="h-4 w-4" /> Connect Gmail</Button>
        <Button variant="outline" onClick={() => setSmtpOpen(true)}><Server className="h-4 w-4" /> Add SMTP account</Button>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">{[...Array(2)].map((_, i) => <div key={i} className="h-48 animate-pulse rounded-xl bg-gray-100" />)}</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {mailboxes.map((mb) => (
            <Card key={mb.id} className="p-6 transition-shadow hover:shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#4F46E5]/10 text-[#4F46E5]">
                    <Mail className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-medium">{mb.email}</p>
                    <p className="text-xs capitalize text-gray-500">{mb.type === "gmail" ? "Gmail" : mb.type === "workspace" ? "Google Workspace" : "SMTP"}</p>
                  </div>
                </div>
                {warmupBadge(mb.warmupStatus)}
              </div>

              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="text-gray-500">Sent today</span>
                  <span className="font-medium">{mb.sentToday} / {mb.dailyLimit}</span>
                </div>
                <Progress value={mb.sentToday} max={mb.dailyLimit} />
              </div>

              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="text-gray-500">Health score</span>
                <span className={`font-semibold ${mb.health >= 90 ? "text-emerald-600" : mb.health >= 80 ? "text-amber-600" : "text-rose-600"}`}>{mb.health}/100</span>
              </div>

              <div className="mt-5 flex gap-3">
                <Button variant="outline" onClick={() => testCreds(mb)} className="flex-1">
                  <KeyRound className="h-4 w-4" /> Test
                </Button>
                <Button variant="outline" onClick={() => { setLimitOpen(mb); setNewLimit(mb.dailyLimit); }} className="flex-1">
                  <Settings2 className="h-4 w-4" /> Daily limit
                </Button>
                <Button variant="danger" onClick={() => disconnect(mb)} className="flex-1"><Unplug className="h-4 w-4" /> Disconnect</Button>
              </div>
              {mb.smtp ? (
                <p className="mt-3 text-xs text-emerald-600">Real SMTP credentials stored ({mb.smtp.host}:{mb.smtp.port}) — missions can send from this mailbox.</p>
              ) : (
                <p className="mt-3 text-xs text-amber-600">No SMTP credentials yet — the agent can queue but not send until you add an App Password.</p>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* OAuth modal */}
      <Modal open={connectOpen} onClose={() => setConnectOpen(false)} title="Connect Gmail account">
        {oauthStep === "email" ? (
          <div className="space-y-4">
            <p className="text-sm text-gray-500">Enter the Gmail or Google Workspace address you want to connect for outreach.</p>
            <Field label="Gmail address">
              <input value={oauthEmail} onChange={(e) => setOauthEmail(e.target.value)} placeholder="you@gmail.com" className={inputCls} type="email" autoFocus />
            </Field>
            <Button onClick={() => setOauthStep("scopes")} className="w-full">Continue with Google</Button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-gray-500">Sellbird is requesting access to <span className="font-medium text-[#0F172A]">{oauthEmail || "your account"}</span>:</p>
            <ul className="space-y-2 rounded-lg border border-[#E5E7EB] p-4 text-sm text-gray-600">
              <li className="flex items-center gap-2"><Mail className="h-4 w-4 text-[#4F46E5]" /> Send emails on your behalf</li>
              <li className="flex items-center gap-2"><MailOpen className="h-4 w-4 text-[#4F46E5]" /> Read replies and thread status</li>
              <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#4F46E5]" /> Manage labels for sent outreach</li>
            </ul>
            <Field label="Google App Password (makes sending real)">
              <input
                value={appPass}
                onChange={(e) => setAppPass(e.target.value)}
                type="password"
                placeholder="xxxxxxxxxxxxxxxx (16 characters)"
                className={inputCls}
              />
            </Field>
            <p className="text-xs text-gray-400">
              Create one at <span className="font-medium">myaccount.google.com/apppasswords</span> (requires 2-Step Verification).
              With an App Password, Sellbird sends through Gmail&apos;s real SMTP server — missions can actually deliver email. Without it the mailbox is stored but the agent can&apos;t send. Leave empty to add the account only.
            </p>
            <p className="text-xs text-gray-400">You can disconnect at any time. The App Password is stored only in this app&apos;s local data store.</p>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setOauthStep("email")} className="flex-1">Back</Button>
              <Button onClick={connect} className="flex-1"><Lock className="h-4 w-4" /> Allow access</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* SMTP modal */}
      <Modal open={smtpOpen} onClose={() => setSmtpOpen(false)} title="Add SMTP account">
        <div className="space-y-4">
          <Field label="SMTP host"><input value={smtpForm.host} onChange={(e) => setSmtpForm({ ...smtpForm, host: e.target.value })} placeholder="smtp.yourdomain.com" className={inputCls} /></Field>
          <Field label="Port"><input value={smtpForm.port} onChange={(e) => setSmtpForm({ ...smtpForm, port: e.target.value })} placeholder="587" className={inputCls} /></Field>
          <Field label="Username (sender email)"><input value={smtpForm.user} onChange={(e) => setSmtpForm({ ...smtpForm, user: e.target.value })} placeholder="outreach@yourdomain.com" className={inputCls} /></Field>
          <Field label="Password / app password"><input value={smtpForm.pass} onChange={(e) => setSmtpForm({ ...smtpForm, pass: e.target.value })} type="password" placeholder="••••••••" className={inputCls} /></Field>
          <Button onClick={addSmtp} className="w-full">Add account</Button>
        </div>
      </Modal>

      {/* Daily limit modal */}
      <Modal open={!!limitOpen} onClose={() => setLimitOpen(null)} title={`Daily limit — ${limitOpen?.email ?? ""}`}>
        <div className="space-y-4">
          <Field label="Max emails per day">
            <input type="number" min={1} max={200} value={newLimit} onChange={(e) => setNewLimit(Number(e.target.value))} className={inputCls} />
          </Field>
          <p className="text-xs text-gray-400">Keep limits under 50 per mailbox while it&apos;s warming up to protect deliverability.</p>
          <Button onClick={saveLimit} className="w-full">Save limit</Button>
        </div>
      </Modal>
    </div>
  );
}
