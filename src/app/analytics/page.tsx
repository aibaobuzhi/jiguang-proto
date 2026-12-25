"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Info, Search } from "lucide-react";
import { useEngageLabStore } from "@/lib/engagelab-store";
import { CHANNEL_CAPABILITIES, isOmnichannel } from "@/lib/engagelab-omni";
import { ChannelType } from "@/lib/engagelab-types";

const GRANULARITIES = ["Day", "Week", "Month", "Quarter", "Year"] as const;

export default function AnalyticsPage() {
  const { state, showToast } = useEngageLabStore();
  const [tab, setTab] = useState<"sending" | "conversions">("sending");
  const [granularity, setGranularity] = useState<(typeof GRANULARITIES)[number]>("Day");
  const [range, setRange] = useState<"30d" | "7d">("30d");
  const [runQuery, setRunQuery] = useState("");
  const [runStatus, setRunStatus] = useState<string>("all");
  const [kindFilter, setKindFilter] = useState<"all" | "single" | "omnichannel">("all");
  const [channelFilter, setChannelFilter] = useState<"all" | ChannelType>("all");

  const allRuns = useMemo(() => {
    return state.campaigns
      .filter((c) => {
        if (kindFilter === "single" && isOmnichannel(c)) return false;
        if (kindFilter === "omnichannel" && !isOmnichannel(c)) return false;
        return true;
      })
      .flatMap((c) =>
        c.runs
          .filter((r) => channelFilter === "all" || (r.channelType ?? c.channelType) === channelFilter)
          .map((r) => ({
            campaignId: c.id,
            campaignCode: c.code,
            campaignName: c.name,
            channelType: r.channelType ?? c.channelType,
            ...r,
          }))
      );
  }, [state.campaigns, kindFilter, channelFilter]);

  const filteredRuns = useMemo(() => {
    return allRuns.filter((r) => {
      if (
        runQuery.trim() &&
        !r.campaignCode.toLowerCase().includes(runQuery.trim().toLowerCase()) &&
        !r.campaignName.toLowerCase().includes(runQuery.trim().toLowerCase())
      ) {
        return false;
      }
      if (runStatus !== "all" && r.status !== runStatus) return false;
      return true;
    });
  }, [allRuns, runQuery, runStatus]);

  const totals = useMemo(() => {
    const successful = allRuns.reduce((s, r) => s + r.sent, 0);
    const failed = allRuns.reduce((s, r) => s + r.failed, 0);
    const messages = successful + failed;
    const clicked = state.campaigns.reduce((s, c) => s + (c.clickedCount ?? 0), 0);
    const conversions = state.campaigns.reduce((s, c) => s + (c.convertedCount ?? 0), 0);
    const revenue = state.campaigns.reduce((s, c) => s + c.conversionRevenue, 0);
    return { messages, successful, failed, clicked, conversions, revenue };
  }, [allRuns, state.campaigns]);

  const handleExportRuns = () => {
    const headers = ["Campaign Code", "Campaign Name", "Run", "Status", "Started", "Planned", "Successful", "Failed", "Skipped"];
    const rows = filteredRuns.map((r) =>
      [r.campaignCode, `"${r.campaignName}"`, `#${r.runNumber}`, r.status, r.startedAt, r.planned, r.sent, r.failed, r.skipped].join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "engagelab-analytics-runs.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Exported analytics runs CSV", "success");
  };

  const chartLabels = ["12-18", "12-19", "12-20", "12-21", "12-22", "12-23", "12-24"];
  const sendSeries = [0, 0, 0, 581, 1958, 12, 0];
  const convSeries = [0, 0, 0, 0, 102, 0, 0];
  const series = tab === "sending" ? sendSeries : convSeries;
  const maxY = Math.max(10, ...series);

  return (
    <div className="px-6 py-5 space-y-5">
      {/* Header + Granularity */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[20px] font-semibold text-[#111827] tracking-[-0.015em]">Analytics</h1>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg bg-[#f3f4f6] p-0.5 text-[12px]">
            {GRANULARITIES.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGranularity(g)}
                className={`rounded-md px-2.5 py-1 transition-colors ${
                  granularity === g ? "bg-white font-medium text-[#111827] shadow-2xs" : "text-[#6b7280]"
                }`}
              >
                {g}
              </button>
            ))}
          </div>
          <select
            aria-label="Date range"
            value={range}
            onChange={(e) => setRange(e.target.value as "30d" | "7d")}
            className="rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[12px] text-[#374151]"
          >
            <option value="30d">Last 30 days 11-25 – 12-24</option>
            <option value="7d">Last 7 days 12-18 – 12-24</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Filter by campaign type"
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value as typeof kindFilter)}
          className="rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[12.5px]"
        >
          <option value="all">All campaign types</option>
          <option value="single">Single-channel</option>
          <option value="omnichannel">Omnichannel</option>
        </select>
        <select
          aria-label="Filter by channel type"
          value={channelFilter}
          onChange={(e) => setChannelFilter(e.target.value as typeof channelFilter)}
          className="rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[12.5px]"
        >
          <option value="all">All channels</option>
          <option value="Telegram Bot">Telegram Bot</option>
          <option value="Email">Email</option>
          <option value="SMS">SMS</option>
          <option value="WhatsApp">WhatsApp</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#eceef2] bg-white">
        <table className="w-full text-left text-[12px]">
          <thead>
            <tr className="bg-[#f9fafb] text-[#6b7280]">
              <th className="py-2 px-3">Channel</th>
              <th className="py-2 px-3">Planned</th>
              <th className="py-2 px-3">Sent</th>
              <th className="py-2 px-3">Delivered</th>
              <th className="py-2 px-3">Impression</th>
              <th className="py-2 px-3">Read</th>
              <th className="py-2 px-3">Clicked</th>
              <th className="py-2 px-3">Converted</th>
            </tr>
          </thead>
          <tbody>
            {(["Telegram Bot", "Email", "SMS", "WhatsApp"] as ChannelType[]).map((type) => {
              const cap = CHANNEL_CAPABILITIES[type];
              return (
                <tr key={type} className="border-t border-[#f3f4f6]">
                  <td className="py-2 px-3">{type}</td>
                  <td className="py-2 px-3">Supported</td>
                  <td className="py-2 px-3">Supported</td>
                  <td className="py-2 px-3">{cap.delivered ? "Supported" : "Not supported"}</td>
                  <td className="py-2 px-3">{cap.impression ? "Supported" : "Not supported"}</td>
                  <td className="py-2 px-3">{cap.read || cap.open ? "Supported" : "Not supported"}</td>
                  <td className="py-2 px-3">Tracked links</td>
                  <td className="py-2 px-3">Supported</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="px-3 py-2 text-[11.5px] text-[#6b7280]">
          Cross-channel totals exclude unsupported stages. Telegram delivered / impression / read are never filled with send counts.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-6 border-b border-[#f0f1f5]">
        {(
          [
            { key: "sending", label: "Sending" },
            { key: "conversions", label: "Conversions" },
          ] as const
        ).map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`relative pb-2.5 text-[13px] ${
                active ? "font-semibold text-[#111827]" : "text-[#6b7280] hover:text-[#111827]"
              }`}
            >
              {t.label}
              {active && <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#111827] rounded-full" />}
            </button>
          );
        })}
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 rounded-xl border border-[#eceef2] bg-white p-5">
        {tab === "sending" ? (
          <>
            <div>
              <div className="inline-flex items-center gap-1 text-[12px] text-[#6b7280]">
                <span>Messages</span>
                <Info className="h-3.5 w-3.5 text-[#9ca3af]" />
              </div>
              <div className="mt-1 text-[22px] font-bold text-[#111827] tabular-nums">
                {totals.messages.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="inline-flex items-center gap-1 text-[12px] text-[#6b7280]">
                <span>Successful people</span>
                <Info className="h-3.5 w-3.5 text-[#9ca3af]" />
              </div>
              <div className="mt-1 text-[22px] font-bold text-[#111827] tabular-nums">
                {totals.successful.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="inline-flex items-center gap-1 text-[12px] text-[#6b7280]">
                <span>People who clicked</span>
                <Info className="h-3.5 w-3.5 text-[#9ca3af]" />
              </div>
              <div className="mt-1 text-[22px] font-bold text-[#111827] tabular-nums">
                {totals.clicked.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="inline-flex items-center gap-1 text-[12px] text-[#6b7280]">
                <span>Failed people</span>
                <Info className="h-3.5 w-3.5 text-[#9ca3af]" />
              </div>
              <div className="mt-1 text-[22px] font-bold text-[#111827] tabular-nums">
                {totals.failed.toLocaleString()}
              </div>
            </div>
          </>
        ) : (
          <>
            <div>
              <div className="inline-flex items-center gap-1 text-[12px] text-[#6b7280]">
                <span>Conversions</span>
                <Info className="h-3.5 w-3.5 text-[#9ca3af]" />
              </div>
              <div className="mt-1 text-[22px] font-bold text-[#111827] tabular-nums">
                {totals.conversions.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="inline-flex items-center gap-1 text-[12px] text-[#6b7280]">
                <span>Conversion rate</span>
                <Info className="h-3.5 w-3.5 text-[#9ca3af]" />
              </div>
              <div className="mt-1 text-[22px] font-bold text-[#111827] tabular-nums">
                {totals.successful > 0 ? `${((totals.conversions / totals.successful) * 100).toFixed(2)}%` : "—"}
              </div>
            </div>
            <div>
              <div className="inline-flex items-center gap-1 text-[12px] text-[#6b7280]">
                <span>Conversion revenue</span>
                <Info className="h-3.5 w-3.5 text-[#9ca3af]" />
              </div>
              <div className="mt-1 text-[22px] font-bold text-[#111827] tabular-nums">
                ${totals.revenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div>
              <div className="inline-flex items-center gap-1 text-[12px] text-[#6b7280]">
                <span>Cost per conversion</span>
                <Info className="h-3.5 w-3.5 text-[#9ca3af]" />
              </div>
              <div className="mt-1 text-[22px] font-bold text-[#111827] tabular-nums">$0.00</div>
            </div>
          </>
        )}
      </div>

      {/* Time-series chart */}
      <div className="rounded-xl border border-[#eceef2] bg-white p-5">
        <div className="flex items-baseline gap-2 mb-4">
          <h2 className="text-[14px] font-semibold text-[#111827]">
            {tab === "sending" ? "Sends over time" : "Conversions over time"}
          </h2>
          <span className="text-[11.5px] text-[#9ca3af]">
            {range === "30d" ? "2026-11-25 – 2026-12-24" : "2026-12-18 – 2026-12-24"} · By {granularity}
          </span>
        </div>

        <div className="w-full overflow-x-auto">
          <svg viewBox="0 0 880 185" className="w-full h-[185px] min-w-[540px]" fill="none">
            <line x1="42" y1="20" x2="860" y2="20" stroke="#f0f1f5" />
            <line x1="42" y1="80" x2="860" y2="80" stroke="#f0f1f5" />
            <line x1="42" y1="140" x2="860" y2="140" stroke="#e5e7eb" />
            <text x="34" y="24" textAnchor="end" fill="#9ca3af" fontSize="10.5">{maxY}</text>
            <text x="34" y="84" textAnchor="end" fill="#9ca3af" fontSize="10.5">{Math.round(maxY / 2)}</text>
            <text x="34" y="144" textAnchor="end" fill="#9ca3af" fontSize="10.5">0</text>

            <polyline
              fill="none"
              stroke={tab === "sending" ? "#5e6bfa" : "#10b981"}
              strokeWidth="2"
              points={series
                .map((v, i) => {
                  const x = 60 + (i * 780) / (chartLabels.length - 1);
                  const y = 140 - (v / maxY) * 120;
                  return `${x},${y}`;
                })
                .join(" ")}
            />

            {chartLabels.map((lbl, i) => {
              const x = 60 + (i * 780) / (chartLabels.length - 1);
              const y = 140 - (series[i] / maxY) * 120;
              return (
                <g key={lbl}>
                  <circle
                    cx={x}
                    cy={y}
                    r="3.5"
                    fill="white"
                    stroke={tab === "sending" ? "#5e6bfa" : "#10b981"}
                    strokeWidth="2"
                  />
                  <text x={x} y="162" textAnchor="middle" fill="#9ca3af" fontSize="11">
                    {lbl}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Runs Table */}
      <div className="space-y-3">
        <h2 className="text-[14px] font-semibold text-[#111827]">Runs</h2>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="relative w-[200px]">
              <input
                type="text"
                value={runQuery}
                onChange={(e) => setRunQuery(e.target.value)}
                placeholder="Filter by campaign ID"
                className="w-full rounded-lg border border-[#e5e7eb] pl-3 pr-8 py-1.5 text-[12.5px] focus:border-[#5e6bfa] focus:outline-none"
              />
              <Search className="h-3.5 w-3.5 text-[#9ca3af] absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>

            <select
              aria-label="Filter runs by status"
              value={runStatus}
              onChange={(e) => setRunStatus(e.target.value)}
              className="rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[12.5px] text-[#374151]"
            >
              <option value="all">All statuses</option>
              <option value="Completed">Completed</option>
              <option value="Stopped">Stopped</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleExportRuns}
            className="rounded-lg border border-[#e5e7eb] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#374151] hover:bg-[#f9fafb]"
          >
            Export this page
          </button>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#eceef2] bg-white">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-[#f9fafb] border-b border-[#f0f1f5] text-[12px] font-medium text-[#6b7280]">
                <th className="py-2.5 px-4">Campaign / run</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Started</th>
                <th className="py-2.5 px-3 text-right">Planned</th>
                <th className="py-2.5 px-3 text-right">Successful</th>
                <th className="py-2.5 px-3 text-right">Failed</th>
                <th className="py-2.5 px-4 text-right">Skipped</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f3f4f6] text-[12.5px]">
              {filteredRuns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#9ca3af]">
                    Nothing was sent in this period
                  </td>
                </tr>
              ) : (
                filteredRuns.map((r) => (
                  <tr key={`${r.campaignId}-${r.runNumber}`} className="hover:bg-[#fafbff]">
                    <td className="py-3 px-4">
                      <Link
                        href={`/campaign/${r.campaignId}`}
                        className="font-medium text-[#111827] hover:text-[#5e6bfa]"
                      >
                        {r.campaignName}
                      </Link>
                      <div className="text-[11px] text-[#9ca3af]">
                        {r.campaignCode} · Run #{r.runNumber}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            r.status === "Completed" ? "bg-[#16a34a]" : "bg-[#9ca3af]"
                          }`}
                        />
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 tabular-nums text-[#374151]">{r.startedAt}</td>
                    <td className="py-3 px-3 text-right tabular-nums">{r.planned.toLocaleString()}</td>
                    <td className="py-3 px-3 text-right tabular-nums">{r.sent.toLocaleString()}</td>
                    <td className="py-3 px-3 text-right tabular-nums">{r.failed.toLocaleString()}</td>
                    <td className="py-3 px-4 text-right tabular-nums">{r.skipped.toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
