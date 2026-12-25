"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Send, AlertTriangle, Info, Pencil } from "lucide-react";
import { useEngageLabStore } from "@/lib/engagelab-store";
import { ChannelIcon, CampaignKindBadge } from "@/components/channel-icons";
import { campaignEditHref, isOmnichannel } from "@/lib/engagelab-omni";

const GRANULARITIES = ["Day", "Week", "Month", "Quarter", "Year"] as const;

export default function OverviewPage() {
  const { state, dismissAttention } = useEngageLabStore();
  const [granularity, setGranularity] = useState<(typeof GRANULARITIES)[number]>("Day");
  const [range, setRange] = useState<"7d" | "30d">("7d");
  const [trendMode, setTrendMode] = useState<"conversions" | "sending">("sending");

  const attentionItems = useMemo(() => {
    return state.campaigns
      .filter(
        (c) =>
          (c.status === "draft" || c.status === "needs_attention" || c.status === "failed" || c.status === "paused") &&
          !state.dismissedAttentionIds.includes(c.id)
      )
      .slice(0, 4);
  }, [state.campaigns, state.dismissedAttentionIds]);

  const upcomingItems = useMemo(() => {
    return state.campaigns.filter(
      (c) => c.status === "scheduled" || c.status === "in_progress" || c.status === "sending"
    );
  }, [state.campaigns]);

  const totals = useMemo(() => {
    const messagesSent = state.campaigns.reduce((s, c) => s + (c.sentCount ?? 0), 0);
    const delivered = state.campaigns.reduce((s, c) => s + (c.deliveredCount ?? 0), 0);
    const failed = state.campaigns.reduce(
      (s, c) => s + c.runs.reduce((rs, r) => rs + r.failed, 0),
      0
    );
    const conversions = state.campaigns.reduce((s, c) => s + (c.convertedCount ?? 0), 0);
    const revenue = state.campaigns.reduce((s, c) => s + c.conversionRevenue, 0);
    return { messagesSent, delivered, failed, conversions, revenue };
  }, [state.campaigns]);

  const statusBreakdown = useMemo(() => {
    const map = {
      Completed: state.campaigns.filter((c) => c.status === "completed").length,
      Stopped: state.campaigns.filter((c) => c.status === "stopped").length,
      Scheduled: state.campaigns.filter((c) => c.status === "scheduled").length,
      Draft: state.campaigns.filter((c) => c.status === "draft").length,
    };
    return Object.entries(map);
  }, [state.campaigns]);

  const chartDays = ["12-18", "12-19", "12-20", "12-21", "12-22", "12-23", "12-24"];
  const sendingPoints = [0, 0, 0, 581, 1958, 0, 0];
  const conversionPoints = [0, 0, 0, 0, 102, 0, 0];
  const activeSeries = trendMode === "sending" ? sendingPoints : conversionPoints;
  const maxVal = Math.max(10, ...activeSeries);

  return (
    <div className="px-6 py-5 space-y-5">
      <h1 className="text-[20px] font-semibold text-[#111827] tracking-[-0.015em]">Overview</h1>

      {/* Top Row: Sending now / Coming up + Needs attention */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Sending now / Coming up */}
        <div className="lg:col-span-5 rounded-xl border border-[#eceef2] bg-white p-4 flex flex-col min-h-[188px]">
          <div className="flex items-center justify-between text-[13px]">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#111827]">
                <Send className="h-3.5 w-3.5 text-[#6b7280]" />
                Sending now
              </span>
              <span className="text-[#e5e7eb]">|</span>
              <span className="font-medium text-[#374151]">
                Coming up {upcomingItems.length > 0 ? `(${upcomingItems.length})` : ""}
              </span>
            </div>
            <Link href="/calendar" className="text-[12px] font-medium text-[#5e6bfa] hover:underline">
              Open calendar
            </Link>
          </div>

          {upcomingItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-dashed border-[#d1d5db] text-[#9ca3af] mb-2">
                <Send className="h-4 w-4" />
              </div>
              <p className="text-[12.5px] text-[#6b7280]">No campaign is sending right now</p>
              <p className="text-[11.5px] text-[#9ca3af] mt-0.5">Nothing is scheduled for the next 7 days</p>
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              {upcomingItems.slice(0, 3).map((c) => (
                <Link
                  key={c.id}
                  href={`/campaign/${c.id}`}
                  className="flex items-center justify-between rounded-lg bg-[#f9fafb] hover:bg-[#eef0ff]/60 px-3 py-2 text-[12.5px] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[#111827] truncate">{c.name}</div>
                    <div className="text-[11px] text-[#6b7280] flex items-center gap-1.5">
                      <CampaignKindBadge kind={c.kind} />
                      {isOmnichannel(c)
                        ? `${(c.steps ?? []).find((s) => s.status !== "completed")?.name ?? "Next step"} · ${c.scheduledDate}`
                        : `${c.scheduleMode === "recurring" ? `Recurring · ${c.recurringFrequency}` : "Scheduled"} · ${c.scheduledDate} ${c.scheduledTime}`}
                    </div>
                  </div>
                  <span className="rounded-full bg-[#eef0ff] px-2 py-0.5 text-[11px] font-medium text-[#5e6bfa] shrink-0 ml-2">
                    {c.status === "sending" ? "Sending" : c.status === "in_progress" ? "In progress" : "Scheduled"}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Needs attention */}
        <div className="lg:col-span-7 rounded-xl border border-[#fde6c4] bg-gradient-to-b from-[#fff8ed] to-white p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[#111827]">
              <AlertTriangle className="h-4 w-4 text-[#f59e0b]" />
              <span>Needs attention</span>
              <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#f59e0b] px-1 text-[10.5px] font-semibold text-white">
                {attentionItems.length}
              </span>
            </div>
            <Link href="/campaign" className="text-[12px] font-medium text-[#5e6bfa] hover:underline">
              View all
            </Link>
          </div>

          {attentionItems.length === 0 ? (
            <div className="py-10 text-center text-[12.5px] text-[#6b7280]">
              All caught up! No campaigns require immediate attention.
            </div>
          ) : (
            <div className="divide-y divide-[#f5ebe0]">
              {attentionItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f3f4f6] text-[#6b7280] shrink-0">
                      <Pencil className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-[#111827] truncate">{item.name}</div>
                      <div className="text-[11.5px] text-[#9ca3af] truncate">
                        {item.attentionReason || "Draft, not submitted yet"}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-[12px] shrink-0">
                    <Link
                      href={campaignEditHref(item)}
                      className="font-medium text-[#5e6bfa] hover:underline"
                    >
                      Resolve
                    </Link>
                    <button
                      type="button"
                      onClick={() => dismissAttention(item.id)}
                      className="text-[#6b7280] hover:text-[#111827]"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Key metrics header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#111827]">
          <span>Key metrics</span>
          <Info className="h-3.5 w-3.5 text-[#9ca3af]" />
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg bg-[#f3f4f6] p-0.5 text-[12px]">
            {GRANULARITIES.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGranularity(g)}
                className={`rounded-md px-2.5 py-1 transition-colors ${
                  granularity === g
                    ? "bg-white font-medium text-[#111827] shadow-2xs"
                    : "text-[#6b7280] hover:text-[#111827]"
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          <select
            aria-label="Date range"
            value={range}
            onChange={(e) => setRange(e.target.value as "7d" | "30d")}
            className="rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[12px] text-[#374151]"
          >
            <option value="7d">Last 7 days 12-18 – 12-24</option>
            <option value="30d">Last 30 days 11-25 – 12-24</option>
          </select>
        </div>
      </div>

      {/* Key metrics + Trend card */}
      <div className="rounded-xl border border-[#eceef2] bg-white p-5 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 divide-y lg:divide-y-0 lg:divide-x divide-[#f0f1f5]">
          <div className="pr-3">
            <div className="inline-flex items-center gap-1 text-[12px] text-[#6b7280]">
              <span>Conversions</span>
              <Info className="h-3 w-3 text-[#9ca3af]" />
            </div>
            <div className="mt-1 text-[22px] font-bold text-[#111827] tabular-nums">
              {totals.conversions.toLocaleString()}
            </div>
            <div className="mt-1 text-[11px] text-[#9ca3af]">vs previous days —</div>
          </div>

          <div className="lg:pl-4 pr-3 pt-2 lg:pt-0">
            <div className="inline-flex items-center gap-1 text-[12px] text-[#6b7280]">
              <span>Conversion revenue</span>
              <Info className="h-3 w-3 text-[#9ca3af]" />
            </div>
            <div className="mt-1 text-[22px] font-bold text-[#111827] tabular-nums">
              ${totals.revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="mt-1 text-[11px] text-[#9ca3af]">vs previous days —</div>
          </div>

          <div className="lg:pl-4 pr-3 pt-2 lg:pt-0">
            <div className="inline-flex items-center gap-1 text-[12px] text-[#6b7280]">
              <span>Messages sent</span>
              <Info className="h-3 w-3 text-[#9ca3af]" />
            </div>
            <div className="mt-1 text-[22px] font-bold text-[#111827] tabular-nums">
              {totals.messagesSent.toLocaleString()}
            </div>
            <div className="mt-1 text-[11px] text-[#9ca3af]">
              Delivered {totals.delivered.toLocaleString()} · Failed {totals.failed.toLocaleString()}
            </div>
          </div>

          <div className="lg:pl-4 pr-3 pt-2 lg:pt-0">
            <div className="inline-flex items-center gap-1 text-[12px] text-[#6b7280]">
              <span>Sending cost</span>
              <Info className="h-3 w-3 text-[#9ca3af]" />
            </div>
            <div className="mt-1 text-[22px] font-bold text-[#111827] tabular-nums">$0.00</div>
            <div className="mt-1 text-[11px] text-[#9ca3af]">vs previous days —</div>
          </div>

          <div className="lg:pl-4 pt-2 lg:pt-0">
            <div className="inline-flex items-center gap-1 text-[12px] text-[#6b7280]">
              <span>Cost per conversion</span>
              <Info className="h-3 w-3 text-[#9ca3af]" />
            </div>
            <div className="mt-1 text-[22px] font-bold text-[#111827] tabular-nums">—</div>
            <div className="mt-1 text-[11px] text-[#9ca3af]">vs previous days —</div>
          </div>
        </div>

        {/* Trend chart */}
        <div className="pt-4 border-t border-[#f3f4f6]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[#111827]">Trend</span>
              <span className="text-[12px] text-[#9ca3af]">By {granularity}</span>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/analytics" className="text-[12px] text-[#5e6bfa] hover:underline">
                View conversion report
              </Link>
              <div className="inline-flex rounded-lg bg-[#f3f4f6] p-0.5 text-[12px]">
                <button
                  type="button"
                  onClick={() => setTrendMode("conversions")}
                  className={`rounded-md px-2.5 py-1 ${
                    trendMode === "conversions" ? "bg-white font-medium text-[#111827] shadow-2xs" : "text-[#6b7280]"
                  }`}
                >
                  Conversions
                </button>
                <button
                  type="button"
                  onClick={() => setTrendMode("sending")}
                  className={`rounded-md px-2.5 py-1 ${
                    trendMode === "sending" ? "bg-white font-medium text-[#111827] shadow-2xs" : "text-[#6b7280]"
                  }`}
                >
                  Sending
                </button>
              </div>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox="0 0 880 180" className="w-full h-[180px] min-w-[540px]" fill="none">
              <line x1="42" y1="20" x2="860" y2="20" stroke="#f0f1f5" />
              <line x1="42" y1="80" x2="860" y2="80" stroke="#f0f1f5" />
              <line x1="42" y1="140" x2="860" y2="140" stroke="#e5e7eb" />
              <text x="34" y="24" textAnchor="end" fill="#9ca3af" fontSize="10.5">{maxVal}</text>
              <text x="34" y="84" textAnchor="end" fill="#9ca3af" fontSize="10.5">{Math.round(maxVal / 2)}</text>
              <text x="34" y="144" textAnchor="end" fill="#9ca3af" fontSize="10.5">0</text>

              <polyline
                fill="none"
                stroke={trendMode === "sending" ? "#5e6bfa" : "#10b981"}
                strokeWidth="2"
                points={activeSeries
                  .map((v, i) => {
                    const x = 60 + (i * 780) / (chartDays.length - 1);
                    const y = 140 - (v / maxVal) * 120;
                    return `${x},${y}`;
                  })
                  .join(" ")}
              />

              {chartDays.map((d, i) => {
                const x = 60 + (i * 780) / (chartDays.length - 1);
                const y = 140 - (activeSeries[i] / maxVal) * 120;
                return (
                  <g key={d}>
                    <circle
                      cx={x}
                      cy={y}
                      r="3.5"
                      fill="white"
                      stroke={trendMode === "sending" ? "#5e6bfa" : "#10b981"}
                      strokeWidth="2"
                    />
                    <text x={x} y="162" textAnchor="middle" fill="#9ca3af" fontSize="11">
                      {d}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* By channel table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            <h2 className="text-[14px] font-semibold text-[#111827]">By channel</h2>
            <span className="text-[11.5px] text-[#9ca3af]">{range === "7d" ? "Last 7 days" : "Last 30 days"}</span>
          </div>
          <Link href="/analytics" className="text-[12px] text-[#5e6bfa] hover:underline">
            View conversion report
          </Link>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#eceef2] bg-white">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="bg-[#f9fafb] border-b border-[#f0f1f5] text-[12px] font-medium text-[#6b7280]">
                <th className="py-2.5 px-4">Channel / sender</th>
                <th className="py-2.5 px-3 text-right">Messages sent</th>
                <th className="py-2.5 px-3 text-right">Sending cost</th>
                <th className="py-2.5 px-3 text-right">Conversions</th>
                <th className="py-2.5 px-3 text-right">Conv. rate</th>
                <th className="py-2.5 px-3 text-right">Cost per conversion</th>
                <th className="py-2.5 px-3 text-right">Conversion revenue</th>
                <th className="py-2.5 px-4 text-right">ROI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f3f4f6] text-[13px]">
              {["Telegram Bot", "Email", "SMS", "WhatsApp"].map((type) => {
                const sent = state.campaigns.reduce((sum, c) => {
                  if (isOmnichannel(c)) {
                    return sum + (c.steps ?? []).filter((s) => s.channelType === type).reduce((n, s) => n + (s.sentCount ?? 0), 0);
                  }
                  return type === "Telegram Bot" ? sum + (c.sentCount ?? 0) : sum;
                }, 0);
                const conv = state.campaigns.reduce((sum, c) => {
                  if (isOmnichannel(c)) {
                    return sum + (c.steps ?? []).filter((s) => s.channelType === type).reduce((n, s) => n + (s.convertedCount ?? 0), 0);
                  }
                  return type === "Telegram Bot" ? sum + (c.convertedCount ?? 0) : sum;
                }, 0);
                const revenue = state.campaigns.reduce((sum, c) => {
                  if (isOmnichannel(c)) {
                    const stepConv = (c.steps ?? []).reduce((n, s) => n + (s.convertedCount ?? 0), 0);
                    const channelConv = (c.steps ?? [])
                      .filter((s) => s.channelType === type)
                      .reduce((n, s) => n + (s.convertedCount ?? 0), 0);
                    if (stepConv === 0) return sum;
                    return sum + (c.conversionRevenue * channelConv) / stepConv;
                  }
                  return type === "Telegram Bot" ? sum + c.conversionRevenue : sum;
                }, 0);
                return (
                  <tr key={type}>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-2 font-medium text-[#111827]">
                        <ChannelIcon type={type} className="h-4 w-4" />
                        {type}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">{sent.toLocaleString()}</td>
                    <td className="py-3 px-3 text-right tabular-nums">{type === "Telegram Bot" ? "$0.00" : "See report"}</td>
                    <td className="py-3 px-3 text-right tabular-nums">{conv.toLocaleString()}</td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      {sent > 0 ? `${((conv / sent) * 100).toFixed(2)}%` : "—"}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">—</td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      ${revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">—</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Summary: Campaigns by Status + Connected Channels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[#eceef2] bg-white p-5">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-[14px] font-semibold text-[#111827]">Campaigns by status</h2>
            <Link href="/campaign" className="text-[12px] text-[#5e6bfa] hover:underline">
              Open campaigns
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {statusBreakdown.map(([label, count]) => (
              <div key={label} className="rounded-lg bg-[#f9fafb] border border-[#f0f1f5] p-3">
                <div className="text-[11.5px] text-[#6b7280]">{label}</div>
                <div className="mt-1 text-[18px] font-bold text-[#111827] tabular-nums">{count}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#eceef2] bg-white p-5">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-[14px] font-semibold text-[#111827]">Connected channels</h2>
            <Link href="/integrations" className="text-[12px] text-[#5e6bfa] hover:underline">
              Manage integrations
            </Link>
          </div>
          <div className="space-y-2">
            {state.channels.slice(0, 8).map((ch) => (
              <div key={ch.id} className="flex items-center justify-between text-[12.5px] py-1">
                <span className="inline-flex items-center gap-2 font-medium text-[#111827]">
                  <ChannelIcon type={ch.channelType} className="h-4 w-4" />
                  {ch.name}
                </span>
                <div className="flex items-center gap-3 text-[12px]">
                  <span className="text-[#6b7280] tabular-nums">{ch.reachable.toLocaleString()} reachable</span>
                  <span className="inline-flex items-center gap-1 text-[#16a34a]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#16a34a]" />
                    {ch.health}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
