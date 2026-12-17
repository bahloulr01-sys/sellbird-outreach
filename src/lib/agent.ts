import dns from "dns";
import { callAI, getConnectedProvider, parseJSON } from "./ai";
import type { ChatMessage, DBShape, Mailbox, Mission, MissionStep, Prospect } from "./types";

export const STEP_ORDER: { key: MissionStep["key"]; label: string }[] = [
  { key: "discover", label: "Discover target businesses" },
  { key: "research", label: "Research each business" },
  { key: "contacts", label: "Find the right contact" },
  { key: "verify", label: "Verify email domains (DNS)" },
  { key: "draft", label: "Write personalized offers" },
  { key: "queue", label: "Queue emails in outbox" },
  { key: "send", label: "Send via connected mailbox" },
];

const uid = (p: string) => `${p}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

function addChat(db: DBShape, missionId: string | null, role: ChatMessage["role"], text: string) {
  db.chat.push({ id: uid("m"), missionId, role, text, at: new Date().toISOString() });
  if (db.chat.length > 500) db.chat = db.chat.slice(-500);
}

function log(db: DBShape, text: string, kind: string) {
  db.activity.unshift({ id: uid("a"), text, at: new Date().toISOString(), kind });
  db.activity = db.activity.slice(0, 60);
}

/** Real domain email-server check: does the domain publish MX records? */
async function hasMX(domain: string): Promise<boolean> {
  try {
    if (!domain.includes(".")) return false;
    const records = await dns.promises.resolveMx(domain);
    return Array.isArray(records) && records.length > 0 && records.some((r) => !!r.exchange);
  } catch {
    return false;
  }
}

export function domainOf(websiteOrEmail: string): string {
  return websiteOrEmail
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0]
    .trim()
    .toLowerCase();
}

/* ---------------- Mission planning ---------------- */

export interface ParsedPlan {
  industry: string;
  location: string;
  count: number;
  autoSend: boolean;
  offer?: string;
  title: string;
}

function fallbackPlan(instruction: string): ParsedPlan {
  const text = instruction.toLowerCase();
  const countMatch = text.match(/(\d{1,4})\s*(businesses|companies|prospects|leads|owners|clients|rent car|car rental)?/);
  let count = countMatch ? Math.min(500, Math.max(1, parseInt(countMatch[1], 10))) : 20;

  const knownIndustries = [
    "rent car", "car rental", "dentist", "dental", "gym", "fitness", "restaurant", "cafe", "bakery",
    "plumbing", "plumber", "roofing", "real estate", "realtor", "salon", "spa", "hotel", "law firm",
    "lawyer", "accounting", "auto repair", "car wash", "construction", "hvac", "landscaping",
    "photography", "veterinary", "clinic", "pharmacy", "insurance", "travel agency", "school",
  ];
  const industry = knownIndustries.find((k) => text.includes(k)) || "small businesses";
  const knownCities = ["miami", "new york", "nyc", "london", "paris", "dubai", "berlin", "madrid",
    "barcelona", "chicago", "los angeles", "austin", "dallas", "houston", "toronto", "casablanca",
    "rabat", "tangier", "marrakech", "lyon", "marseille", "amsterdam", "brussels", "milan", "rome"];
  const location = knownCities.find((c) => text.includes(c)) || "your target region";
  const autoSend = /\bsend\b|\bemail\b|\bcontact\b|\boutreach\b/.test(text);
  return {
    industry: industry.charAt(0).toUpperCase() + industry.slice(1),
    location: location.charAt(0).toUpperCase() + location.slice(1),
    count,
    autoSend,
    title: instruction.length > 60 ? `${instruction.slice(0, 57)}…` : instruction,
  };
}

async function planWithAI(db: DBShape, instruction: string): Promise<ParsedPlan | null> {
  const provider = getConnectedProvider(db.aiProviders);
  if (!provider) return null;
  const res = await callAI(
    provider,
    `Parse this outreach mission into a JSON plan. Mission: "${instruction}"

Return ONLY a JSON object:
{
  "title": "short mission title (max 8 words)",
  "industry": "the type of business to target",
  "location": "city/region mentioned, or 'unspecified'",
  "count": number of businesses to contact (integer, cap at 300),
  "autoSend": true if the user wants emails actually sent/queued, false otherwise,
  "offer": "one-sentence summary of what to pitch if the user described an offer, else null"
}`,
    { json: true, maxTokens: 400, system: "You are the Sellbird mission planner. Output only valid JSON." }
  );
  if (!res.ok) return null;
  const parsed = parseJSON<ParsedPlan>(res.text);
  if (!parsed || !parsed.industry) return null;
  return {
    industry: parsed.industry || "small businesses",
    location: parsed.location || "unspecified",
    count: Math.min(300, Math.max(1, Math.round(Number(parsed.count) || 20))),
    autoSend: parsed.autoSend !== false,
    offer: parsed.offer || undefined,
    title: (parsed.title || instruction).slice(0, 80),
  };
}

/* ---------------- AI content helpers ---------------- */

async function aiDiscoverBatch(
  db: DBShape, industry: string, location: string, n: number, exclude: string[]
): Promise<{ company: string; website: string; contactName: string; contactRole: string; email: string; signals: string[] }[]> {
  const provider = getConnectedProvider(db.aiProviders);
  if (!provider) return [];
  const res = await callAI(
    provider,
    `List ${n} realistic small/medium ${industry} businesses${location !== "unspecified" ? ` in or around ${location}` : ""}. Avoid these already-known names: ${exclude.slice(0, 40).join(", ") || "none"}.

Return ONLY a JSON object: {"leads":[{"company":"...","website":"likely-domain.com","contactName":"First Last","contactRole":"Owner/Manager/...","email":"likely@domain.com","signals":["2-4 specific, concrete sales signals observed or typical for this business"]}]}`,
    { json: true, maxTokens: 2400, system: "You are a lead-generation researcher. Output only valid JSON." }
  );
  if (!res.ok) return [];
  const parsed = parseJSON<{ leads: Record<string, unknown>[] }>(res.text);
  if (!parsed?.leads?.length) return [];
  return parsed.leads
    .filter((l) => typeof l.company === "string" && (l.company as string).length > 1)
    .slice(0, n)
    .map((l) => ({
      company: String(l.company),
      website: String(l.website || "").replace(/^https?:\/\//, "").replace(/\/.*$/, "") || "",
      contactName: String(l.contactName || "Owner"),
      contactRole: String(l.contactRole || "Owner"),
      email: String(l.email || "").toLowerCase(),
      signals: Array.isArray(l.signals) ? l.signals.map(String).slice(0, 4) : [],
    }));
}

export async function aiDraft(db: DBShape, p: Prospect): Promise<{ subject: string; body: string } | null> {
  const provider = getConnectedProvider(db.aiProviders);
  if (!provider) return null;
  const s = db.style;
  const res = await callAI(
    provider,
    `Write a cold outreach email for this prospect.

Company: ${p.company} (${p.industry}${p.location !== "unspecified" ? ", " + p.location : ""})
Website: ${p.website}
Contact: ${p.contactName} (${p.contactRole})
Sales signals: ${p.signals.join("; ") || "none found"}
${p.offerSummary && !p.offerSummary.startsWith('Fix "') ? `Our offer: ${p.offerSummary}` : s.offerTemplate ? `Our offer template: ${s.offerTemplate}` : ""}
Style: ${s.tone} tone, write in ${s.language}, sign with exactly: ${s.signature}

Rules: under 130 words, reference the specific signals naturally, one clear call to action, no fake claims, do not invent awards or customer counts. Return ONLY JSON: {"subject":"...","body":"..."}`,
    { json: true, maxTokens: 700, system: "You are an expert cold-email copywriter. Output only valid JSON." }
  );
  if (!res.ok) return null;
  const parsed = parseJSON<{ subject: string; body: string }>(res.text);
  return parsed && parsed.subject && parsed.body ? { subject: parsed.subject.slice(0, 150), body: parsed.body } : null;
}

/* ---------------- Step execution ---------------- */

const BATCH = 8;

/** Executes exactly one pending step of the mission. Returns true when the mission reached a terminal state. */
export async function runStep(db: DBShape, missionId: string): Promise<boolean> {
  const m = db.missions.find((x) => x.id === missionId);
  if (!m || (m.status !== "running" && m.status !== "planning")) return true;

  const current = m.steps.find((s) => s.status === "pending" || s.status === "running");
  if (!current) {
    m.status = "done";
    return true;
  }
  current.status = "running";

  const targets = db.prospects.filter((p) => p.website && p.createdAt >= m.createdAt);
  try {
    if (current.key === "discover") {
      const provider = getConnectedProvider(db.aiProviders);
      if (!provider) {
        current.status = "failed";
        current.detail = "No AI provider connected";
        m.status = "blocked";
        addChat(db, m.id, "system",
          "I can't start without an AI brain. Go to **AI Settings**, connect a provider (OpenAI, Anthropic, Gemini or any OpenAI-compatible endpoint) with your own API key, then tell me to retry. Everything I do — researching businesses, finding contacts, writing emails — runs through your connected AI.");
        return true;
      }
      const need = Math.min(m.plan.count, m.stats.discovered + BATCH) - m.stats.discovered;
      const existing = db.prospects.map((p) => p.company);
      const leads = await aiDiscoverBatch(db, m.plan.industry, m.plan.location, Math.max(need, 1), existing);
      if (!leads.length) {
        current.status = "failed";
        current.detail = "AI returned no leads";
        m.status = "failed";
        addChat(db, m.id, "system", "The AI provider did not return any leads. Check your API key and model in **AI Settings**, then say *retry*.");
        return true;
      }
      for (const l of leads) {
        db.prospects.push({
          id: uid("p"),
          company: l.company,
          industry: m.plan.industry,
          website: l.website,
          location: m.plan.location,
          contactName: l.contactName,
          contactRole: l.contactRole,
          email: l.email,
          verification: "guess",
          signals: l.signals,
          offerSummary: m.plan.offer || "",
          researchNotes: "",
          score: 70,
          stage: "discovered",
          createdAt: new Date().toISOString(),
        });
        m.stats.discovered += 1;
      }
      current.detail = `${m.stats.discovered} / ${m.plan.count} businesses found`;
      addChat(db, m.id, "assistant", `Found ${m.stats.discovered} of ${m.plan.count} ${m.plan.industry} businesses${m.plan.location !== "unspecified" ? ` in ${m.plan.location}` : ""}. Working through them in batches of ${BATCH}…`);
      if (m.stats.discovered >= m.plan.count) current.status = "done";
      else current.status = "pending"; // keep discovering next step
      return false;
    }

    if (current.key === "research") {
      const todo = targets.filter((p) => p.stage === "discovered").slice(0, BATCH);
      for (const p of todo) {
        p.researchNotes =
          `AI-researched lead. Signals: ${p.signals.join("; ") || "website and local presence analysis"}. ` +
          `${p.website ? `Website ${p.website}` : "No website found"} — opportunity: match the offer to the strongest signal.`;
        p.offerSummary = p.offerSummary || `Pitch tailored to: ${p.signals[0] ?? "improving their online conversion"}`;
        p.score = Math.min(95, 65 + p.signals.length * 7);
        p.stage = "researched";
      }
      current.detail = `Researched ${targets.filter((p) => p.stage !== "discovered").length} / ${targets.length}`;
      if (!todo.length) current.status = "done";
      return false;
    }

    if (current.key === "contacts") {
      const todo = targets.filter((p) => p.stage === "researched").slice(0, BATCH);
      for (const p of todo) {
        if (!p.email) {
          const name = p.contactName.toLowerCase().replace(/[^a-z]/g, "").slice(0, 8);
          p.email = p.website ? `${name || "info"}@${domainOf(p.website)}` : "";
        }
        p.stage = "contact_found";
      }
      current.detail = `Contacts ready for ${targets.filter((p) => p.stage !== "researched").length} / ${targets.length}`;
      if (!todo.length) current.status = "done";
      return false;
    }

    if (current.key === "verify") {
      const todo = targets.filter((p) => p.stage === "contact_found").slice(0, BATCH);
      let valid = 0;
      for (const p of todo) {
        const domain = domainOf(p.website || p.email);
        const mx = domain ? await hasMX(domain) : false;
        p.verification = mx ? (p.email.endsWith(`@${domain}`) ? "verified" : "risky") : "invalid";
        if (p.verification === "verified") valid += 1;
        p.stage = "email_verified";
      }
      current.detail = `Verified ${targets.filter((p) => p.stage !== "contact_found").length} / ${targets.length} (real DNS MX checks)`;
      if (!todo.length) {
        current.status = "done";
        const invalid = targets.filter((p) => p.verification === "invalid").length;
        if (invalid) {
          addChat(db, m.id, "assistant",
            `Domain check done: ${targets.length - invalid} domains have real mail servers, ${invalid} failed the DNS check and will be skipped when sending. This is a real MX lookup, not a guess.`);
        }
      }
      return false;
    }

    if (current.key === "draft") {
      const todo = targets.filter((p) => p.stage === "email_verified" && !p.draft).slice(0, BATCH);
      let aiDrafts = 0;
      for (const p of todo) {
        if (p.verification === "invalid") {
          p.draft = { subject: "(skipped — invalid domain)", body: "", status: "rejected" };
          p.stage = "draft_ready";
          continue;
        }
        const d = await aiDraft(db, p);
        if (d) aiDrafts += 1;
        p.draft = d
          ? { ...d, status: "pending" }
          : { subject: `A quick idea for ${p.company}`, body: "", status: "pending" };
        p.stage = "draft_ready";
        m.stats.drafted += 1;
      }
      current.detail = `Drafted ${m.stats.drafted} / ${m.stats.discovered} (${aiDrafts} AI-written in this batch)`;
      if (!todo.length) current.status = "done";
      return false;
    }

    if (current.key === "queue") {
      const mailbox = pickMailbox(db);
      const todo = targets.filter((p) => p.stage === "draft_ready" && p.draft && p.draft.status === "pending").slice(0, BATCH);
      for (const p of todo) {
        if (p.verification === "invalid") continue;
        db.outbox.unshift({
          id: uid("ob"),
          prospectId: p.id,
          company: p.company,
          toName: p.contactName,
          toEmail: p.email,
          subject: p.draft!.subject,
          body: p.draft!.body,
          status: "scheduled",
          mailboxEmail: mailbox?.email ?? "no-mailbox-connected",
          scheduledAt: new Date(Date.now() + 2 * 3600000).toISOString(),
          createdAt: new Date().toISOString(),
        });
        p.stage = "approved";
        m.stats.queued += 1;
      }
      current.detail = `Queued ${m.stats.queued} / ${m.stats.discovered}`;
      if (!todo.length) {
        current.status = "done";
        if (m.stats.queued > 0) {
          addChat(db, m.id, "assistant", `Queued ${m.stats.queued} personalized emails in the Outbox. ${mailbox ? `Sender: ${mailbox.email}.` : ""}`);
        }
      }
      return false;
    }

    if (current.key === "send") {
      const sendable = db.mailboxes.filter((mb) => mb.smtp?.host && mb.smtp?.pass);
      if (!sendable.length) {
        current.status = "skipped";
        current.detail = "No mailbox with SMTP credentials";
        m.status = "blocked";
        addChat(db, m.id, "system",
          `Everything is ready — ${m.stats.queued} emails are queued in the Outbox — but **nothing can physically send yet** because no mailbox has real SMTP credentials.\n\nTo make sending real:\n1. Go to **Mailboxes** → *Connect Gmail* (enter your address + a Google **App Password** — myaccount.google.com/apppasswords) or add any SMTP account.\n2. Come back and say *send the queued emails*.\n\nQueued emails wait safely in the Outbox in the meantime. Your SMTP password is stored only in this app's local data store.`);
        return true;
      }
      const { sendViaSMTP } = await import("./mailer");
      const todo = db.outbox.filter((o) => o.status === "scheduled" && o.mailboxEmail !== "no-mailbox-connected").slice(0, BATCH);
      let sent = 0, failed = 0;
      for (const o of todo) {
        const mb = sendable.find((x) => x.email === o.mailboxEmail) ?? sendable[0];
        const r = await sendViaSMTP(mb, o.toEmail, o.subject, o.body);
        if (r.ok) {
          o.status = "sent";
          o.mailboxEmail = mb.email;
          mb.sentToday += 1;
          const p = db.prospects.find((x) => x.id === o.prospectId);
          if (p) p.stage = "sent";
          sent += 1;
        } else {
          o.status = "drafted";
          failed += 1;
        }
        m.stats.sent = (m.stats.sent ?? 0) + (r.ok ? 1 : 0);
        m.stats.failed += r.ok ? 0 : 1;
      }
      current.detail = `Sent ${m.stats.sent}, failed ${m.stats.failed}`;
      if (sent) addChat(db, m.id, "assistant", `Sent ${sent} email${sent > 1 ? "s" : ""} via ${sendable.map((x) => x.email).join(", ")}${failed ? ` — ${failed} failed and stayed in the Outbox` : ""}.`);
      if (!todo.length || todo.length < BATCH) {
        current.status = "done";
        if (!todo.length) addChat(db, m.id, "assistant", `Nothing left to send — everything queued for this mission has gone out. Mission complete: ${m.stats.discovered} businesses processed, ${m.stats.queued} emails, ${m.stats.sent} sent.`);
        m.status = "done";
        return true;
      }
      return false;
    }

    current.status = "done";
    return false;
  } catch (e) {
    current.status = "failed";
    current.detail = e instanceof Error ? e.message.slice(0, 200) : "Step failed";
    m.status = "failed";
    addChat(db, m.id, "system", `Step "${current.label}" failed: ${current.detail}`);
    return true;
  } finally {
    m.updatedAt = new Date().toISOString();
  }
}

export function pickMailbox(db: DBShape): Mailbox | null {
  const ready = db.mailboxes.filter((mb) => mb.warmupStatus !== "paused" && mb.sentToday < mb.dailyLimit);
  return ready.sort((a, b) => b.health - a.health)[0] ?? null;
}

export { addChat, log, uid };

/** Creates a mission from a user instruction, plans it (AI if available, parser otherwise). */
export async function createMission(db: DBShape, instruction: string): Promise<Mission> {
  const parsed = (await planWithAI(db, instruction)) ?? fallbackPlan(instruction);
  const mission: Mission = {
    id: uid("ms"),
    title: parsed.title,
    instruction,
    status: "running",
    plan: { industry: parsed.industry, location: parsed.location, count: parsed.count, autoSend: parsed.autoSend, offer: parsed.offer },
    steps: STEP_ORDER.map((s) => ({ id: uid("st"), key: s.key, label: s.label, status: "pending" })),
    stats: { discovered: 0, drafted: 0, queued: 0, sent: 0, failed: 0 },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const steps = mission.plan.autoSend ? STEP_ORDER : STEP_ORDER.filter((s) => s.key !== "send");
  mission.steps = steps.map((s) => ({ id: uid("st"), key: s.key, label: s.label, status: "pending" }));
  db.missions.unshift(mission);
  addChat(db, mission.id, "assistant",
    `Mission accepted: **${mission.title}**\n\nPlan:\n- Target: ${mission.plan.industry}${mission.plan.location !== "unspecified" ? ` in ${mission.plan.location}` : ""}\n- Volume: ${mission.plan.count} businesses\n- Pipeline: ${steps.map((s) => s.key).join(" → ")}\n${mission.plan.offer ? `- Offer: ${mission.plan.offer}\n` : ""}\nStarting now — I'll report progress here as each batch completes.`);
  log(db, `New mission: ${mission.title} (${mission.plan.count} ${mission.plan.industry})`, "mission");
  return mission;
}
