"use client";

import { X, ChevronRight } from "lucide-react";
import React from "react";

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] ${className}`}>
      {children}
    </div>
  );
}

export function Badge({ children, tone = "gray" }: { children: React.ReactNode; tone?: "gray" | "green" | "amber" | "red" | "indigo" }) {
  const tones: Record<string, string> = {
    gray: "bg-gray-100 text-gray-600",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-rose-50 text-rose-700",
    indigo: "bg-[#4F46E5]/10 text-[#4F46E5]",
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function Button({
  children,
  onClick,
  variant = "primary",
  className = "",
  disabled,
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "outline" | "ghost" | "danger";
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  const styles: Record<string, string> = {
    primary: "bg-[#4F46E5] text-white hover:bg-[#4338CA] shadow-sm",
    outline: "border border-[#E5E7EB] bg-white text-[#0F172A] hover:bg-gray-50",
    ghost: "text-gray-600 hover:bg-gray-100 hover:text-[#0F172A]",
    danger: "border border-rose-200 text-rose-600 hover:bg-rose-50",
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-[#0F172A]/30" onClick={onClose} />
      <div className={`fade-in relative max-h-[90vh] w-full ${wide ? "max-w-3xl" : "max-w-lg"} overflow-y-auto rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-xl`}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#0F172A]">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-[#0F172A]">
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Progress({ value, max }: { value: number; max: number }) {
  const pct = Math.min(100, Math.round((value / Math.max(max, 1)) * 100));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100" role="progressbar" aria-valuenow={pct}>
      <div className="h-full rounded-full bg-[#4F46E5] transition-all duration-500" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function StageFlow({ stage }: { stage: string }) {
  const stages = ["Discovered", "Researched", "Contact", "Verified", "Draft", "Approved", "Sent", "Replied"];
  const order = ["discovered", "researched", "contact_found", "email_verified", "draft_ready", "approved", "sent", "replied"];
  const idx = order.indexOf(stage);
  return (
    <div className="flex flex-wrap items-center gap-1">
      {stages.map((s, i) => (
        <React.Fragment key={s}>
          <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
              i < idx ? "bg-[#4F46E5]/10 text-[#4F46E5]" : i === idx ? "bg-[#4F46E5] text-white" : "bg-gray-100 text-gray-400"
            }`}
          >
            {s}
          </span>
          {i < stages.length - 1 && <ChevronRight className="h-3 w-3 text-gray-300" />}
        </React.Fragment>
      ))}
    </div>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-[#0F172A]">{label}</span>
      {children}
    </label>
  );
}

export const inputCls =
  "w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2.5 text-sm text-[#0F172A] placeholder:text-gray-400 focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15 transition-colors";
