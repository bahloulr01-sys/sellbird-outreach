export type Stage =
  | "discovered"
  | "researched"
  | "contact_found"
  | "email_verified"
  | "draft_ready"
  | "approved"
  | "sent"
  | "replied";

export const STAGES: { id: Stage; label: string }[] = [
  { id: "discovered", label: "Discovered" },
  { id: "researched", label: "Researched" },
  { id: "contact_found", label: "Contact found" },
  { id: "email_verified", label: "Email verified" },
  { id: "draft_ready", label: "Draft ready" },
  { id: "approved", label: "Approved" },
  { id: "sent", label: "Sent" },
  { id: "replied", label: "Replied" },
];

export type Verification = "verified" | "risky" | "guess" | "invalid";

export interface Prospect {
  id: string;
  company: string;
  industry: string;
  website: string;
  location: string;
  contactName: string;
  contactRole: string;
  email: string;
  verification: Verification;
  signals: string[];
  offerSummary: string;
  researchNotes: string;
  score: number;
  stage: Stage;
  createdAt: string;
  draft?: {
    subject: string;
    body: string;
    status: "pending" | "approved" | "rejected";
  };
}

export interface Mailbox {
  id: string;
  email: string;
  type: "gmail" | "workspace" | "smtp";
  dailyLimit: number;
  sentToday: number;
  warmupStatus: "warming" | "ready" | "paused";
  health: number;
  connectedAt: string;
}

export interface AIProvider {
  id: string;
  key: "openai" | "anthropic" | "gemini" | "custom";
  name: string;
  apiKey: string;
  model: string;
  status: "connected" | "not_configured";
}

export interface OutboxEmail {
  id: string;
  prospectId: string;
  company: string;
  toName: string;
  toEmail: string;
  subject: string;
  body: string;
  status: "drafted" | "approved" | "scheduled" | "sent";
  mailboxEmail: string;
  scheduledAt: string;
  createdAt: string;
  opened?: boolean;
  replied?: boolean;
}

export interface DBShape {
  prospects: Prospect[];
  mailboxes: Mailbox[];
  aiProviders: AIProvider[];
  outbox: OutboxEmail[];
  activity: { id: string; text: string; at: string; kind: string }[];
  style: {
    tone: "friendly" | "direct" | "formal";
    language: string;
    signature: string;
    offerTemplate: string;
  };
}
