"use client";

import React, { useEffect, useState } from "react";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar,
} from "recharts";
import { TrendingUp, MessageSquare, Send, Users } from "lucide-react";
import { Card, Badge } from "../ui";

interface StatsShape {
  stats: { prospectsFound: number; emailsVerified: number; draftsPending: number; repliesToday: number; sentTotal: number; replyRate: string; activeMailboxes: number; aiConnected: boolean };
  sentPerDay: { date: string; sent: number }[];
  repliesByStage: { stage: string; count: number }[];
  topOffers: { offer: string; industry: string; sent: number; replies: number; rate: string }[];
}

export default function NumbersView() {
  const [data, setData] = useState<StatsShape | null>(null);

  useEffect(() => {
    fetch("/api/stats").then((r) => r.json()).then(setData);
  }, []);

  if (!data) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => <div key={i} className="h-48 animate-pulse rounded-xl bg-gray-100" />)}
      </div>
    );
  }

  const s = data.stats;
  const kpis = [
    { label: "Emails sent (all time)", value: s.sentTotal, icon: Send },
    { label: "Reply rate", value: s.replyRate, icon: MessageSquare },
    { label: "Prospects found", value: s.prospectsFound, icon: Users },
    { label: "Active mailboxes", value: s.activeMailboxes, icon: TrendingUp },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Card key={k.label} className="p-5 transition-shadow hover:shadow-md">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#4F46E5]/10 text-[#4F46E5]">
                <Icon className="h-4 w-4" />
              </span>
              <p className="mt-4 text-2xl font-semibold tracking-tight">{k.value}</p>
              <p className="mt-1 text-sm text-gray-500">{k.label}</p>
            </Card>
          );
        })}
      </div>

      <Card className="p-6">
        <h3 className="text-sm font-semibold">Emails sent per day — last 14 days</h3>
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.sentPerDay} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#6B7280" }} tickLine={false} axisLine={{ stroke: "#E5E7EB" }} />
              <YAxis tick={{ fontSize: 12, fill: "#6B7280" }} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E5E7EB", fontSize: 13 }} />
              <Line type="monotone" dataKey="sent" stroke="#4F46E5" strokeWidth={2.5} dot={{ r: 3, fill: "#4F46E5" }} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h3 className="text-sm font-semibold">Prospects by stage (funnel)</h3>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.repliesByStage} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize: 10, fill: "#6B7280" }} tickLine={false} axisLine={{ stroke: "#E5E7EB" }} interval={0} angle={-30} textAnchor="end" height={60} />
                <YAxis tick={{ fontSize: 12, fill: "#6B7280" }} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E5E7EB", fontSize: 13 }} cursor={{ fill: "#4F46E510" }} />
                <Bar dataKey="count" fill="#4F46E5" radius={[6, 6, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="overflow-hidden p-0">
          <div className="p-6 pb-0">
            <h3 className="text-sm font-semibold">Top-performing offers</h3>
          </div>
          <div className="max-h-96 overflow-y-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead className="sticky top-0 bg-white">
                <tr className="text-left text-xs uppercase tracking-wide text-gray-400">
                  <th className="px-6 py-3 font-medium">Offer</th>
                  <th className="px-4 py-3 font-medium">Industry</th>
                  <th className="px-4 py-3 font-medium">Sent</th>
                  <th className="px-4 py-3 font-medium">Replies</th>
                  <th className="px-6 py-3 font-medium">Rate</th>
                </tr>
              </thead>
              <tbody>
                {data.topOffers.map((o) => (
                  <tr key={o.offer} className="border-t border-[#E5E7EB]">
                    <td className="px-6 py-3 font-medium text-[#0F172A]">{o.offer}</td>
                    <td className="px-4 py-3 text-gray-500">{o.industry}</td>
                    <td className="px-4 py-3">{o.sent}</td>
                    <td className="px-4 py-3">{o.replies}</td>
                    <td className="px-6 py-3"><Badge tone="green">{o.rate}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
