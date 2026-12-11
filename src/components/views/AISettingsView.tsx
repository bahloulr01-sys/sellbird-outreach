"use client";

import React, { useEffect, useState } from "react";
import { KeyRound, CheckCircle2, CircleDashed, Save } from "lucide-react";
import { Card, Button, Badge, Field, inputCls } from "../ui";
import { useToast } from "../Toast";
import type { AIProvider } from "@/lib/types";

const PROVIDER_META: Record<string, { models: string[]; blurb: string; placeholder: string }> = {
  openai: {
    models: ["gpt-4o", "gpt-4o-mini", "o3-mini", "gpt-4.1"],
    blurb: "Great all-round drafting quality. Fast and reliable for personalized outreach at volume.",
    placeholder: "sk-…",
  },
  anthropic: {
    models: ["claude-sonnet-4-5", "claude-opus-4-1", "claude-haiku-4"],
    blurb: "Excellent at nuanced, human-sounding emails that avoid the 'AI smell'.",
    placeholder: "sk-ant-…",
  },
  gemini: {
    models: ["gemini-2.5-pro", "gemini-2.5-flash"],
    blurb: "Long-context research summaries plus solid drafting. Generous free tier.",
    placeholder: "AI…",
  },
  custom: {
    models: ["llama-3.1-70b", "mistral-large", "custom-model-name"],
    blurb: "Point Sellbird at any OpenAI-compatible endpoint — OpenRouter, vLLM, or your own gateway.",
    placeholder: "https://api.example.com/v1  +  key",
  },
};

export default function AISettingsView() {
  const toast = useToast();
  const [providers, setProviders] = useState<AIProvider[]>([]);
  const [drafts, setDrafts] = useState<Record<string, { apiKey: string; model: string; baseUrl?: string }>>({});
  const [style, setStyle] = useState({ tone: "friendly", language: "English", signature: "", offerTemplate: "" });
  const [testing, setTesting] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/ai-providers")
      .then((r) => r.json())
      .then((data) => {
        setProviders(data.providers);
        setStyle(data.style);
        const d: Record<string, { apiKey: string; model: string }> = {};
        for (const p of data.providers) d[p.key] = { apiKey: p.apiKey, model: p.model };
        setDrafts(d);
      });
  }, []);

  const saveProvider = async (key: string) => {
    const d = drafts[key];
    const res = await fetch("/api/ai-providers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider: { key, apiKey: d.apiKey, model: d.model, baseUrl: (drafts as Record<string, { apiKey: string; model: string; baseUrl?: string }>)[key]?.baseUrl } }),
    });
    const data = await res.json();
    setProviders((prev) => prev.map((p) => (p.key === key ? data.provider : p)));
    toast(data.provider.status === "connected" ? `${data.provider.name} connected` : `${data.provider.name} cleared`, data.provider.status === "connected" ? "success" : "info");
  };

  const testConnection = async (key: string) => {
    const d = drafts[key];
    setTesting(key);
    const res = await fetch("/api/ai-providers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "test", provider: { key, apiKey: d.apiKey, model: d.model, baseUrl: (drafts as Record<string, { apiKey: string; model: string; baseUrl?: string }>)[key]?.baseUrl } }),
    });
    const data = await res.json();
    setTesting(null);
    if (!d.apiKey) {
      toast("No API key set — enter a key first", "error");
      return;
    }
    if (data.ok) {
      await saveProvider(key);
      toast(`Real connection test passed — the model replied: “${(data.reply || "pong").slice(0, 40)}”`, "success");
    } else {
      toast(`Connection failed: ${data.error ?? "unknown error"}`, "error");
    }
  };

  const saveStyle = async () => {
    await fetch("/api/ai-providers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ style }),
    });
    toast("Writing style saved");
  };

  return (
    <div className="space-y-8">
      <div className="grid gap-4 md:grid-cols-2">
        {providers.map((p) => {
          const meta = PROVIDER_META[p.key] ?? PROVIDER_META.custom;
          const d = drafts[p.key] ?? { apiKey: "", model: meta.models[0] };
          return (
            <Card key={p.key} className="p-6 transition-shadow hover:shadow-md">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{p.name}</p>
                  <p className="mt-1 text-xs text-gray-500">{meta.blurb}</p>
                </div>
                {p.status === "connected" ? (
                  <Badge tone="green"><CheckCircle2 className="h-3 w-3" /> Connected</Badge>
                ) : (
                  <Badge tone="gray"><CircleDashed className="h-3 w-3" /> Not configured</Badge>
                )}
              </div>
              <div className="mt-5 space-y-4">
                <Field label="API key">
                  <input
                    type="password"
                    value={d.apiKey}
                    onChange={(e) => setDrafts({ ...drafts, [p.key]: { ...d, apiKey: e.target.value } })}
                    placeholder={meta.placeholder}
                    className={inputCls}
                  />
                </Field>
                <Field label="Model">
                  <select
                    value={d.model}
                    onChange={(e) => setDrafts({ ...drafts, [p.key]: { ...d, model: e.target.value } })}
                    className={inputCls}
                  >
                    {meta.models.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </Field>
                {p.key === "custom" && (
                  <Field label="Base URL (OpenAI-compatible)">
                    <input
                      value={(drafts as Record<string, { apiKey: string; model: string; baseUrl?: string }>)[p.key]?.baseUrl ?? ""}
                      onChange={(e) => setDrafts({ ...drafts, [p.key]: { ...d, baseUrl: e.target.value } })}
                      placeholder="https://openrouter.ai/api/v1"
                      className={inputCls}
                    />
                  </Field>
                )}
                <div className="flex gap-3">
                  <Button onClick={() => testConnection(p.key)} disabled={testing === p.key} className="flex-1">
                    <KeyRound className="h-4 w-4" /> {testing === p.key ? "Testing…" : "Test connection"}
                  </Button>
                  <Button variant="outline" onClick={() => saveProvider(p.key)} className="flex-1"><Save className="h-4 w-4" /> Save</Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="p-6">
        <h3 className="text-sm font-semibold">Writing style</h3>
        <p className="mt-1 text-sm text-gray-500">Every AI draft follows these rules. Changes apply to new drafts only.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Tone">
            <select value={style.tone} onChange={(e) => setStyle({ ...style, tone: e.target.value })} className={inputCls}>
              <option value="friendly">Friendly</option>
              <option value="direct">Direct</option>
              <option value="formal">Formal</option>
            </select>
          </Field>
          <Field label="Language">
            <select value={style.language} onChange={(e) => setStyle({ ...style, language: e.target.value })} className={inputCls}>
              <option>English</option>
              <option>German</option>
              <option>Spanish</option>
              <option>French</option>
            </select>
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Signature">
            <textarea
              value={style.signature}
              onChange={(e) => setStyle({ ...style, signature: e.target.value })}
              rows={3}
              className={`${inputCls} resize-none`}
              placeholder={"Best,\nAlex Rivera\nGrowth Partners Studio"}
            />
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Offer template">
            <textarea
              value={style.offerTemplate}
              onChange={(e) => setStyle({ ...style, offerTemplate: e.target.value })}
              rows={4}
              className={`${inputCls} resize-none`}
              placeholder="We help {{industry}} businesses in {{location}} fix {{signals}}…"
            />
          </Field>
          <p className="mt-2 text-xs text-gray-400">
            Variables: <code className="rounded bg-gray-100 px-1">{"{{company}}"}</code>{" "}
            <code className="rounded bg-gray-100 px-1">{"{{industry}}"}</code>{" "}
            <code className="rounded bg-gray-100 px-1">{"{{location}}"}</code>{" "}
            <code className="rounded bg-gray-100 px-1">{"{{signals}}"}</code>{" "}
            <code className="rounded bg-gray-100 px-1">{"{{contactName}}"}</code>
          </p>
        </div>
        <Button onClick={saveStyle} className="mt-5"><Save className="h-4 w-4" /> Save style</Button>
      </Card>
    </div>
  );
}
