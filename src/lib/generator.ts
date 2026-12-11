import type { Prospect, Stage } from "./types";

const COMPANIES = [
  { name: "Ridgeway Plumbing Co.", industry: "Home Services", site: "ridgewayplumbing.com" },
  { name: "Solstice Bakehouse", industry: "Food & Beverage", site: "solsticebakehouse.com" },
  { name: "Attic Light Photography", industry: "Creative", site: "atticlight.studio" },
  { name: "Granite Peak Martial Arts", industry: "Fitness", site: "granitepeakma.com" },
  { name: "Cedar Lane Veterinary", industry: "Healthcare", site: "cedarlanenvet.com" },
  { name: "Bloom & Thistle Florist", industry: "Retail", site: "bloomsandthistle.com" },
  { name: "Provoke Marketing Group", industry: "Professional Services", site: "provokemg.com" },
  { name: "Summit View Realty", industry: "Real Estate", site: "summitviewrealty.com" },
  { name: "Weldworks Fabrication", industry: "Manufacturing", site: "weldworksfab.com" },
  { name: "Petal City Day Spa", industry: "Wellness", site: "petalcityspa.com" },
  { name: "Foul Line Sports Bar", industry: "Restaurants", site: "foullinebar.com" },
  { name: "Quill & Code Software", industry: "Technology", site: "quillcode.io" },
];

const PEOPLE = [
  ["Tomás Rivera", "Owner"], ["Karen Feldman", "Operations Director"], ["Devon Achebe", "Founder"],
  ["Rachel Stein", "General Manager"], ["Hiro Tanaka", "Managing Partner"], ["Paige Whitmore", "CEO"],
  ["Bilal Haddad", "Co-owner"], ["Greta Johansson", "Practice Manager"], ["Curtis Boyd", "Sales Lead"],
  ["Noor Rahman", "Director of Growth"], ["Elena Petrova", "Founder"], ["Jack McAllister", "President"],
];

const CITIES = ["Portland, OR", "Tampa, FL", "Boise, ID", "Providence, RI", "Tucson, AZ", "Asheville, NC", "Omaha, NE", "Savannah, GA"];

const SIGNAL_POOL = [
  "No online booking system",
  "Website not updated since 2023",
  "Expanding to a 2nd location",
  "Hiring is up on job boards",
  "No mobile optimization",
  "Reviews trending down this quarter",
  "New service offering not on the site",
  "No email capture anywhere",
  "Competitor outranks them locally",
  "Running paid ads to a slow landing page",
  "Waitlist managed manually",
  "No pricing transparency",
];

const VERIFICATIONS = ["verified", "verified", "risky", "guess", "invalid"] as const;

let counter = Date.now();
export function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function makeProspect(i: number): Prospect {
  const c = pick(COMPANIES);
  const [name, role] = pick(PEOPLE);
  const domain = c.site;
  const emailLocal = name.toLowerCase().replace(/[^a-z]/g, "").slice(0, 8);
  const verification = pick([...VERIFICATIONS]);
  const signals = [...new Set([pick(SIGNAL_POOL), pick(SIGNAL_POOL), pick(SIGNAL_POOL)])].slice(0, 3);
  counter += 1;
  return {
    id: `p-new-${counter}`,
    company: c.name,
    industry: c.industry,
    website: domain,
    location: pick(CITIES),
    contactName: name,
    contactRole: role,
    email: `${emailLocal}@${domain}`,
    verification,
    signals,
    offerSummary: `Fix "${signals[0]}" with a targeted ${c.industry.toLowerCase()} package — audit, rebuild the broken conversion path, and capture demand the new push is creating.`,
    researchNotes: `Found via ${pick(["Google Maps crawl", "local news mention", "job board posting", "industry directory", "social media activity"])}. ${domain} loads slowly on mobile and has no clear conversion path. ${signals[0]} is the strongest angle right now.`,
    score: 60 + Math.floor(Math.random() * 35),
    stage: "discovered",
    createdAt: new Date().toISOString(),
  };
}

export function generateProspects(count?: number): Prospect[] {
  const n = count ?? 3 + Math.floor(Math.random() * 3);
  return Array.from({ length: n }, (_, i) => makeProspect(i));
}

/** Advance prospects one stage; generate a draft when reaching draft_ready. */
export function advanceProspect(p: Prospect): Prospect {
  const order: Stage[] = ["discovered", "researched", "contact_found", "email_verified", "draft_ready", "approved", "sent", "replied"];
  const idx = order.indexOf(p.stage);
  if (idx < 0 || idx >= order.length - 1) return p;
  const next = order[idx + 1];
  const updated: Prospect = { ...p, stage: next };
  if (next === "email_verified" && p.verification === "verified") {
    updated.verification = "verified";
  }
  if (next === "draft_ready" && !updated.draft) {
    updated.draft = generateDraft(updated);
  }
  return updated;
}

export function generateDraft(p: Prospect): { subject: string; body: string; status: "pending" } {
  const first = p.contactName.split(" ")[0];
  const main = p.signals[0] ? p.signals[0].toLowerCase() : "your website's conversion gaps";
  const extra = p.signals[1] ? p.signals[1].toLowerCase() : null;
  const subject =
    p.verification === "invalid" || p.verification === "guess"
      ? `A quick idea for ${p.company}`
      : `${p.signals[0] ?? "A quick growth idea"} — an idea for ${p.company}`;
  const body = `Hi ${first},

I was researching ${p.industry.toLowerCase()} businesses in ${p.location} and came across ${p.company}. ${extra ? `Two things stood out: ${p.signals[0].toLowerCase()}, and ${extra}.` : `One thing stood out: ${p.signals[0]?.toLowerCase() ?? "your website could be doing more for you"}.`}

Here's the opportunity: businesses in your situation typically lose measurable demand to exactly this gap. We build targeted fixes — usually a focused landing page, a working booking or quote flow, and clear messaging — and similar clients see 20-30% more booked inquiries within 60 days.

Would it be worth a 15-minute call this week? I'll come prepared with a short audit of ${p.website} — useful even if we never work together.

Best,
Alex Rivera`;
  return { subject, body, status: "pending" };
}

export function toOutbox(p: Prospect, mailboxEmail: string) {
  return {
    id: `ob-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    prospectId: p.id,
    company: p.company,
    toName: p.contactName,
    toEmail: p.email,
    subject: p.draft!.subject,
    body: p.draft!.body,
    status: "scheduled" as const,
    mailboxEmail,
    scheduledAt: new Date(Date.now() + 2 * 3600000).toISOString(),
    createdAt: new Date().toISOString(),
  };
}
