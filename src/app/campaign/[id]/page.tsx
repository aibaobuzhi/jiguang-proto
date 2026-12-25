"use client";

import React, { useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pencil, Copy, Info, Check } from "lucide-react";
import { useEngageLabStore } from "@/lib/engagelab-store";
import { CampaignStatusBadge } from "@/components/status-badge";
import { TelegramPreview } from "@/components/telegram-preview";
import { campaignEditHref, isOmnichannel, CHANNEL_CAPABILITIES } from "@/lib/engagelab-omni";
import { CampaignKindBadge, ChannelIcon } from "@/components/channel-icons";
import { ChannelPreview } from "@/components/channel-previews";

type DetailTab = "report" | "configuration" | "activity";
type DropOffStage = "planned_sent" | "sent_delivered" | "delivered_clicked" | "clicked_converted";

export default function CampaignDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { state, copyCampaign, updateCampaign, showToast } = useEngageLabStore();

  const campaign = state.campaigns.find((c) => c.id === id) ?? state.campaigns[0];
  const channel = state.channels.find((ch) => ch.id === campaign?.channelId);

  const [tab, setTab] = useState<DetailTab>("report");
  const [dropOffStage, setDropOffStage] = useState<DropOffStage>("planned_sent");
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(campaign?.name ?? "");
  const [reportView, setReportView] = useState<"summary" | "step" | "channel">("summary");

  if (!campaign) {
    return (
      <div className="p-8 text-center">
        <p className="text-[14px] text-[#6b7280] mb-3">Campaign not found.</p>
        <Link href="/campaign" className="text-[#5e6bfa] text-[13px] font-medium hover:underline">
          Back to Campaign list
        </Link>
      </div>
    );
  }

  const handleExportCsv = () => {
    const headers = ["Campaign ID", "Name", "Status", "Channel", "Planned", "Sent", "Delivered", "Clicked", "Converted", "Cost"];
    const row = [
      campaign.code,
      `"${campaign.name.replaceAll('"', '""')}"`,
      campaign.status,
      channel?.name ?? "—",
      String(campaign.plannedCount),
      String(campaign.sentCount ?? 0),
      String(campaign.deliveredCount ?? "N/A"),
      String(campaign.clickedCount ?? "N/A"),
      String(campaign.convertedCount ?? "N/A"),
      campaign.cost ?? "Free",
    ];
    const csv = [headers.join(","), row.join(",")].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${campaign.code}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${campaign.code}-report.csv`, "success");
  };

  const handleCopyCampaign = () => {
    const dup = copyCampaign(campaign.id);
    if (dup) router.push(campaignEditHref(dup));
  };

  const handleCopyCode = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(campaign.code).catch(() => {});
    }
    showToast(`Copied ID ${campaign.code}`, "success");
  };

  const saveInlineName = () => {
    if (nameDraft.trim() && nameDraft.trim() !== campaign.name) {
      updateCampaign(campaign.id, { name: nameDraft.trim() }, "Renamed campaign");
      showToast("Campaign name updated", "success");
    }
    setEditingName(false);
  };

  const planned = campaign.plannedCount;
  const sent = campaign.sentCount ?? 0;
  const sentPct = planned > 0 ? ((sent / planned) * 100).toFixed(1) + "%" : "0.0%";
  const notSent = Math.max(0, planned - sent);

  const funnelRows = [
    { label: "Planned", value: planned, pct: planned > 0 ? "100%" : "0%", barPct: planned > 0 ? 100 : 0 },
    { label: "Sent", value: sent, pct: sentPct, barPct: planned > 0 ? (sent / planned) * 100 : 0 },
    {
      label: "Delivered",
      value: campaign.deliveredCount,
      pct: campaign.deliveredCount !== null && planned > 0 ? `${((campaign.deliveredCount / planned) * 100).toFixed(1)}%` : "Not supported",
      barPct: campaign.deliveredCount !== null && planned > 0 ? (campaign.deliveredCount / planned) * 100 : 0,
    },
    { label: "Impression", value: null, pct: "Not supported", barPct: 0 },
    { label: "Read", value: null, pct: "Not supported", barPct: 0 },
    {
      label: "Clicked",
      value: campaign.clickedCount,
      pct: campaign.clickedCount !== null && planned > 0 ? `${((campaign.clickedCount / planned) * 100).toFixed(1)}%` : "N/A",
      barPct: campaign.clickedCount !== null && planned > 0 ? (campaign.clickedCount / planned) * 100 : 0,
    },
    {
      label: "Converted",
      value: campaign.convertedCount,
      pct: campaign.trackConversions
        ? campaign.convertedCount !== null && planned > 0
          ? `${((campaign.convertedCount / planned) * 100).toFixed(1)}%`
          : "0.0%"
        : "Not set",
      barPct: campaign.convertedCount !== null && planned > 0 ? (campaign.convertedCount / planned) * 100 : 0,
    },
  ];

  // Time series for Send timing chart
  const timingLabels = [
    "12-23 16:00",
    "12-23 18:00",
    "12-23 20:00",
    "12-23 22:00",
    "12-24 00:00",
    "12-24 02:00",
    "12-24 04:00",
    "12-24 06:00",
    "12-24 08:00",
    "12-24 10:00",
    "12-24 12:00",
    "12-24 14:00",
  ];
  const maxY = sent > 0 ? Math.max(10, Math.ceil(sent * 1.15)) : 1;
  const successSeries = timingLabels.map((_, idx) => (sent > 0 && idx === 1 ? sent : 0));
  const replySeries = timingLabels.map((_, idx) => (campaign.repliedCount > 0 && idx === 2 ? campaign.repliedCount : 0));

  return (
    <div className="px-6 py-5">
      {/* Top Header */}
      <div className="flex items-start justify-between gap-4 mb-3">
        <div>
          <div className="flex items-center gap-2">
            <Link
              href="/campaign"
              className="rounded-md p-1 text-[#374151] hover:bg-[#f3f4f6] transition-colors"
              title="Back to Campaign list"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            {editingName ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && saveInlineName()}
                  className="rounded-md border border-[#5e6bfa] px-2 py-0.5 text-[15px] font-semibold text-[#111827] focus:outline-none"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={saveInlineName}
                  className="rounded-md bg-[#5e6bfa] p-1 text-white"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <>
                <h1 className="text-[16px] font-semibold text-[#111827]">{campaign.name}</h1>
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(campaign.name);
                    setEditingName(true);
                  }}
                  className="text-[#9ca3af] hover:text-[#374151]"
                  title="Edit name"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pl-7 mt-1 text-[12px] text-[#9ca3af]">
            <CampaignStatusBadge status={campaign.status} stoppedPercent={campaign.stoppedPercent} />
            <CampaignKindBadge kind={campaign.kind} />
            <span>·</span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1 hover:text-[#5e6bfa] transition-colors"
            >
              <span>ID {campaign.code}</span>
              <Copy className="h-3 w-3" />
            </button>
            <span>·</span>
            <span>{campaign.createdBy}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyCampaign}
            className="rounded-lg border border-[#e5e7eb] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#374151] hover:bg-[#f9fafb]"
          >
            Copy Campaign
          </button>
        </div>
      </div>

      {/* Tabs + Export CSV */}
      <div className="flex items-center justify-between border-b border-[#f0f1f5] mb-5">
        <div className="flex items-center gap-6">
          {(
            [
              { key: "report", label: "Report" },
              { key: "configuration", label: "Configuration" },
              { key: "activity", label: "Activity log" },
            ] as const
          ).map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`relative pb-2.5 text-[13px] transition-colors ${
                  active
                    ? "font-semibold text-[#111827]"
                    : "font-normal text-[#6b7280] hover:text-[#111827]"
                }`}
              >
                {t.label}
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#111827] rounded-full" />
                )}
              </button>
            );
          })}
        </div>

        {tab === "report" && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="mb-2 rounded-lg border border-[#e5e7eb] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#374151] hover:bg-[#f9fafb]"
          >
            Export CSV
          </button>
        )}
      </div>

      {/* TAB 1: REPORT */}
      {tab === "report" && (
        <div className="space-y-5">
          {isOmnichannel(campaign) && (
            <div className="space-y-4">
              <div className="inline-flex rounded-lg bg-[#f3f4f6] p-0.5 text-[12px]">
                {(
                  [
                    { key: "summary", label: "Overall" },
                    { key: "step", label: "By step" },
                    { key: "channel", label: "By channel" },
                  ] as const
                ).map((v) => (
                  <button
                    key={v.key}
                    type="button"
                    onClick={() => setReportView(v.key)}
                    className={`rounded-md px-2.5 py-1 ${
                      reportView === v.key ? "bg-white font-medium text-[#111827] shadow-2xs" : "text-[#6b7280]"
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>

              {campaign.trackConversions && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="rounded-xl border border-[#eceef2] p-4">
                    <div className="text-[12px] text-[#6b7280]">Deduped conversions</div>
                    <div className="mt-1 text-[20px] font-bold">{campaign.convertedCount ?? 0}</div>
                    <div className="text-[11px] text-[#9ca3af]">Last-touch by step · counted once per user</div>
                  </div>
                  <div className="rounded-xl border border-[#eceef2] p-4">
                    <div className="text-[12px] text-[#6b7280]">Incremental conversions</div>
                    <div className="mt-1 text-[20px] font-bold">{campaign.incrementalConversions ?? "—"}</div>
                    <div className="text-[11px] text-[#9ca3af]">
                      {campaign.significanceP !== null && campaign.significanceP !== undefined
                        ? campaign.significanceP < 0.05
                          ? `Significant · p=${campaign.significanceP}`
                          : `Not significant · p=${campaign.significanceP}`
                        : campaign.holdoutEnabled
                        ? "Holdout comparison"
                        : "No holdout"}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#eceef2] p-4">
                    <div className="text-[12px] text-[#6b7280]">Holdout users</div>
                    <div className="mt-1 text-[20px] font-bold">{(campaign.holdoutCount ?? 0).toLocaleString()}</div>
                    <div className="text-[11px] text-[#9ca3af]">Same users stay in holdout on every step</div>
                  </div>
                  <div className="rounded-xl border border-[#eceef2] p-4">
                    <div className="text-[12px] text-[#6b7280]">Revenue</div>
                    <div className="mt-1 text-[20px] font-bold">
                      ${campaign.conversionRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>
                </div>
              )}

              {(reportView === "step" || reportView === "summary") && (
                <div className="overflow-x-auto rounded-xl border border-[#eceef2]">
                  <table className="w-full text-left text-[12.5px]">
                    <thead>
                      <tr className="bg-[#f9fafb] text-[#6b7280]">
                        <th className="py-2 px-3">Step</th>
                        <th className="py-2 px-3">Channel</th>
                        <th className="py-2 px-3 text-right">Planned</th>
                        <th className="py-2 px-3 text-right">Sent</th>
                        <th className="py-2 px-3 text-right">Clicked</th>
                        <th className="py-2 px-3 text-right">Converted</th>
                        <th className="py-2 px-3 text-right">Cost</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(campaign.steps ?? []).map((step) => (
                        <tr key={step.id} className="border-t border-[#f3f4f6]">
                          <td className="py-2 px-3">{step.name}</td>
                          <td className="py-2 px-3">
                            <span className="inline-flex items-center gap-1.5">
                              <ChannelIcon type={step.channelType} className="h-3.5 w-3.5" />
                              {step.channelType}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-right">{step.plannedCount.toLocaleString()}</td>
                          <td className="py-2 px-3 text-right">{step.sentCount?.toLocaleString() ?? "—"}</td>
                          <td className="py-2 px-3 text-right">{step.clickedCount?.toLocaleString() ?? "—"}</td>
                          <td className="py-2 px-3 text-right">{step.convertedCount?.toLocaleString() ?? "—"}</td>
                          <td className="py-2 px-3 text-right">{step.cost ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {reportView === "channel" && (
                <div className="overflow-x-auto rounded-xl border border-[#eceef2]">
                  <table className="w-full text-left text-[12.5px]">
                    <thead>
                      <tr className="bg-[#f9fafb] text-[#6b7280]">
                        <th className="py-2 px-3">Channel</th>
                        <th className="py-2 px-3">Delivered</th>
                        <th className="py-2 px-3">Read / open</th>
                        <th className="py-2 px-3 text-right">Sent</th>
                        <th className="py-2 px-3 text-right">Clicked</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Array.from(new Set((campaign.steps ?? []).map((s) => s.channelType))).map((type) => {
                        const rows = (campaign.steps ?? []).filter((s) => s.channelType === type);
                        const sent = rows.reduce((n, s) => n + (s.sentCount ?? 0), 0);
                        const clicked = rows.reduce((n, s) => n + (s.clickedCount ?? 0), 0);
                        const cap = CHANNEL_CAPABILITIES[type];
                        return (
                          <tr key={type} className="border-t border-[#f3f4f6]">
                            <td className="py-2 px-3">{type}</td>
                            <td className="py-2 px-3">{cap.delivered ? "Supported" : "Not supported"}</td>
                            <td className="py-2 px-3">{cap.read || cap.open ? "Supported" : "Not supported"}</td>
                            <td className="py-2 px-3 text-right">{sent.toLocaleString()}</td>
                            <td className="py-2 px-3 text-right">{clicked.toLocaleString()}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <p className="px-3 py-2 text-[11.5px] text-[#6b7280]">
                    Telegram Bot does not report delivered, impression or read. Those stages stay “Not supported” and are never filled with send counts.
                  </p>
                </div>
              )}
            </div>
          )}

          {!campaign.trackConversions && (
            <div className="flex items-center gap-2 rounded-xl border border-[#eceef2] bg-white px-4 py-3 text-[12.5px] text-[#4b5563]">
              <Info className="h-4 w-4 text-[#6b7280] shrink-0" />
              <span>This campaign has no conversion goal, so conversions are not tracked.</span>
            </div>
          )}

          {/* Reach + Channel engagement */}
          <div className="rounded-xl border border-[#eceef2] bg-white p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Reach Funnel */}
            <div className="lg:col-span-8">
              <div className="flex items-center justify-between mb-4">
                <div className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#111827]">
                  <span>Reach</span>
                  <Info className="h-3.5 w-3.5 text-[#9ca3af]" />
                </div>
                <span className="text-[11.5px] text-[#9ca3af]">of Planned</span>
              </div>

              <div className="space-y-4">
                {funnelRows.map((row) => (
                  <div key={row.label} className="grid grid-cols-12 items-center gap-3 text-[12.5px]">
                    <div className="col-span-2 text-[#4b5563]">{row.label}</div>
                    <div className="col-span-7">
                      <div className="h-2 w-full rounded-full bg-[#f3f4f6] overflow-hidden">
                        {row.barPct > 0 && (
                          <div
                            className="h-full rounded-full bg-[#5e6bfa] transition-all"
                            style={{ width: `${Math.max(2, row.barPct)}%` }}
                          />
                        )}
                      </div>
                    </div>
                    <div className="col-span-1 text-right font-semibold tabular-nums text-[#111827]">
                      {row.value !== null ? row.value.toLocaleString() : "—"}
                    </div>
                    <div className="col-span-2 text-right text-[11.5px] text-[#9ca3af]">
                      {row.pct}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Channel engagement */}
            <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#f3f4f6] pt-4 lg:pt-0 lg:pl-6">
              <h3 className="text-[14px] font-semibold text-[#111827] mb-3.5">Channel engagement</h3>
              <div className="space-y-2.5">
                {[
                  { label: "People who clicked", value: campaign.clickedCount !== null ? campaign.clickedCount.toLocaleString() : "N/A", info: true },
                  { label: "People who replied", value: campaign.repliedCount.toLocaleString(), info: false },
                  { label: "People who blocked", value: campaign.blockedCount.toLocaleString(), info: false },
                  { label: "Unsubscribed people", value: campaign.unsubscribedCount.toLocaleString(), info: false },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-xl bg-[#f7f8fa] px-3.5 py-2.5"
                  >
                    <div className="text-[11.5px] text-[#6b7280]">{metric.label}</div>
                    <div className="mt-1 inline-flex items-center gap-1 text-[15px] font-semibold text-[#111827] tabular-nums">
                      <span>{metric.value}</span>
                      {metric.info && metric.value === "N/A" && (
                        <Info className="h-3.5 w-3.5 text-[#9ca3af]" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Drop-off analysis */}
          <div className="rounded-xl border border-[#eceef2] bg-white p-5">
            <div className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#111827] mb-4">
              <span>Drop-off analysis</span>
              <Info className="h-3.5 w-3.5 text-[#9ca3af]" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
              {[
                {
                  key: "planned_sent" as const,
                  title: "Planned → Sent",
                  stat: `${notSent} not sent`,
                  sub: planned > 0 ? `${((notSent / planned) * 100).toFixed(1)}% of Planned` : "0.0% of Planned",
                },
                {
                  key: "sent_delivered" as const,
                  title: "Sent → Delivered",
                  stat: campaign.deliveredCount !== null ? `${Math.max(0, sent - campaign.deliveredCount)} undelivered` : "— Not supported",
                  sub: "",
                },
                {
                  key: "delivered_clicked" as const,
                  title: "Delivered → Clicked",
                  stat: campaign.clickedCount !== null ? `${campaign.clickedCount} clicked` : "— N/A",
                  sub: "",
                },
                {
                  key: "clicked_converted" as const,
                  title: "Clicked → Converted",
                  stat: campaign.trackConversions ? `${campaign.convertedCount ?? 0} converted` : "— Not set",
                  sub: "",
                },
              ].map((card) => {
                const active = dropOffStage === card.key;
                return (
                  <button
                    key={card.key}
                    type="button"
                    onClick={() => setDropOffStage(card.key)}
                    className={`text-left rounded-xl border p-3.5 transition-all ${
                      active
                        ? "border-[#5e6bfa] bg-[#fafbff] ring-1 ring-[#5e6bfa]/20"
                        : "border-[#eceef2] bg-white hover:border-[#d1d5db]"
                    }`}
                  >
                    <div className="text-[12.5px] font-medium text-[#111827]">{card.title}</div>
                    <div className="mt-1.5 text-[13px] font-semibold text-[#111827]">{card.stat}</div>
                    {card.sub && <div className="mt-0.5 text-[11px] text-[#9ca3af]">{card.sub}</div>}
                  </button>
                );
              })}
            </div>

            {/* Detail Box */}
            <div className="rounded-xl bg-[#f7f8fa] px-4 py-3.5">
              {dropOffStage === "planned_sent" ? (
                <div>
                  <div className="text-[12.5px] font-medium text-[#111827] pb-2.5 border-b border-[#eceef2]">
                    Planned → Sent · <span className="text-[#6b7280] font-normal">{notSent} not sent</span>
                  </div>
                  {campaign.dropOffPlannedToSent.length > 0 ? (
                    <div className="divide-y divide-[#eceef2]">
                      {campaign.dropOffPlannedToSent.map((item) => (
                        <div key={item.label} className="py-3">
                          <div className="flex items-center gap-2 text-[12.5px]">
                            <span
                              className="h-2 w-2 rounded-xs shrink-0"
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="font-semibold text-[#111827]">{item.label}</span>
                            <span className="font-semibold text-[#111827] tabular-nums">{item.count}</span>
                            <span className="text-[#9ca3af] tabular-nums">{item.percentage}%</span>
                          </div>
                          <p className="mt-1 pl-4 text-[12px] text-[#6b7280]">{item.description}</p>
                          {item.subLabel && (
                            <div className="mt-1.5 pl-4 flex items-center justify-between text-[12px] text-[#4b5563]">
                              <span>{item.subLabel}</span>
                              <span className="tabular-nums font-medium">{item.subCount}</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-4 text-[12.5px] text-[#6b7280]">
                      No drop-off reasons recorded for this stage.
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-3 text-[12.5px] text-[#6b7280]">
                  Detailed breakdown is not available for this channel stage on Telegram Bot.
                </div>
              )}
            </div>
          </div>

          {/* Send timing SVG chart */}
          <div className="rounded-xl border border-[#eceef2] bg-white p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[14px] font-semibold text-[#111827]">Send timing</h3>
              <span className="text-[11.5px] text-[#9ca3af]">1 hour · 12-23 – 12-24</span>
            </div>

            <div className="w-full overflow-x-auto">
              <svg viewBox="0 0 900 185" className="w-full h-[185px] min-w-[640px]" fill="none">
                {/* Gridlines */}
                <line x1="36" y1="20" x2="880" y2="20" stroke="#f0f1f5" strokeWidth="1" />
                <line x1="36" y1="140" x2="880" y2="140" stroke="#e5e7eb" strokeWidth="1" />
                <text x="26" y="24" textAnchor="end" fill="#9ca3af" fontSize="11">{maxY}</text>
                <text x="26" y="144" textAnchor="end" fill="#9ca3af" fontSize="11">0</text>

                {/* Successful line */}
                <polyline
                  fill="none"
                  stroke="#5e6bfa"
                  strokeWidth="1.75"
                  points={successSeries
                    .map((val, idx) => {
                      const x = 42 + (idx * 830) / (timingLabels.length - 1);
                      const y = 140 - (val / maxY) * 120;
                      return `${x},${y}`;
                    })
                    .join(" ")}
                />

                {/* Replied line */}
                <polyline
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="1.75"
                  points={replySeries
                    .map((val, idx) => {
                      const x = 42 + (idx * 830) / (timingLabels.length - 1);
                      const y = 140 - (val / maxY) * 120;
                      return `${x},${y}`;
                    })
                    .join(" ")}
                />

                {/* Dots + X labels */}
                {timingLabels.map((lbl, idx) => {
                  const x = 42 + (idx * 830) / (timingLabels.length - 1);
                  const sy = 140 - (successSeries[idx] / maxY) * 120;
                  const ry = 140 - (replySeries[idx] / maxY) * 120;
                  return (
                    <g key={lbl}>
                      <circle cx={x} cy={sy} r="3" fill="white" stroke="#5e6bfa" strokeWidth="1.5" />
                      <circle cx={x} cy={ry} r="3" fill="white" stroke="#10b981" strokeWidth="1.5" />
                      <text x={x} y="160" textAnchor="middle" fill="#9ca3af" fontSize="10">
                        {lbl}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="flex items-center justify-center gap-6 mt-1 text-[11.5px] text-[#6b7280]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full border-[1.5px] border-[#5e6bfa] bg-white" />
                Successful
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full border-[1.5px] border-[#10b981] bg-white" />
                People who replied
              </span>
            </div>
          </div>

          {/* Runs table */}
          <div className="rounded-xl border border-[#eceef2] bg-white p-5">
            <h3 className="text-[14px] font-semibold text-[#111827] mb-1">Runs</h3>
            <div className="flex items-center gap-1.5 text-[12px] text-[#6b7280] mb-3.5">
              <span>Delivery cost</span>
              <Info className="h-3.5 w-3.5 text-[#9ca3af]" />
              <span className="font-semibold text-[#111827]">Free</span>
            </div>

            <div className="overflow-x-auto rounded-lg border border-[#f0f1f5]">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="bg-[#f9fafb] border-b border-[#f0f1f5] text-[12px] font-medium text-[#6b7280]">
                    <th className="py-2.5 px-4">Run</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Time</th>
                    <th className="py-2.5 px-3 text-right">Planned</th>
                    <th className="py-2.5 px-3 text-right">Sent</th>
                    <th className="py-2.5 px-3 text-right">Delivered</th>
                    <th className="py-2.5 px-3 text-right">Failed</th>
                    <th className="py-2.5 px-3 text-right">Skipped</th>
                    <th className="py-2.5 px-4 text-right">Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f3f4f6] text-[12.5px]">
                  {campaign.runs.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-6 text-center text-[#9ca3af]">
                        No runs executed yet.
                      </td>
                    </tr>
                  ) : (
                    campaign.runs.map((run) => (
                      <tr key={run.runNumber}>
                        <td className="py-3 px-4 font-medium text-[#5e6bfa]">#{run.runNumber}</td>
                        <td className="py-3 px-3">
                          <span className="inline-flex items-center gap-1.5 text-[#111827]">
                            <span className="h-2 w-2 rounded-full bg-[#16a34a]" />
                            {run.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-[#374151]">
                          {run.startedAt} → {run.endedAt}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums">{run.planned}</td>
                        <td className="py-3 px-3 text-right tabular-nums">{run.sent}</td>
                        <td className="py-3 px-3 text-right tabular-nums">{run.delivered ?? "—"}</td>
                        <td className="py-3 px-3 text-right tabular-nums">{run.failed}</td>
                        <td className="py-3 px-3 text-right tabular-nums">{run.skipped}</td>
                        <td className="py-3 px-4 text-right tabular-nums">{run.cost}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CONFIGURATION */}
      {tab === "configuration" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left summary card */}
          <div className="lg:col-span-8 rounded-xl border border-[#eceef2] bg-white p-6 space-y-6">
            {/* Basics */}
            <div>
              <h3 className="text-[13.5px] font-semibold text-[#111827] mb-3">Basics</h3>
              <dl className="grid grid-cols-12 gap-y-2.5 text-[13px]">
                <dt className="col-span-4 text-[#9ca3af]">Name</dt>
                <dd className="col-span-8 text-[#111827] font-medium">{campaign.name}</dd>
                <dt className="col-span-4 text-[#9ca3af]">Description</dt>
                <dd className="col-span-8 text-[#374151]">{campaign.description || "—"}</dd>
                <dt className="col-span-4 text-[#9ca3af]">Tags</dt>
                <dd className="col-span-8">
                  {campaign.tags.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {campaign.tags.map((t) => (
                        <span key={t} className="rounded bg-[#f3f4f6] px-2 py-0.5 text-[12px] text-[#374151]">
                          {t}
                        </span>
                      ))}
                    </div>
                  ) : (
                    "—"
                  )}
                </dd>
                <dt className="col-span-4 text-[#9ca3af]">Created by</dt>
                <dd className="col-span-8">
                  <div className="text-[#111827]">{campaign.createdBy}</div>
                  <div className="text-[11.5px] text-[#9ca3af]">{campaign.createdAt}</div>
                </dd>
              </dl>
            </div>

            {/* Audience */}
            <div className="pt-4 border-t border-[#f3f4f6]">
              <h3 className="text-[13.5px] font-semibold text-[#111827] mb-3">Audience</h3>
              <dl className="grid grid-cols-12 gap-y-2.5 text-[13px]">
                <dt className="col-span-4 text-[#9ca3af]">Audience</dt>
                <dd className="col-span-8 text-[#111827] font-medium">
                  {campaign.audienceMode === "followers"
                    ? "Channel followers"
                    : campaign.includeSegmentIds
                        .map((sid) => state.segments.find((s) => s.id === sid)?.name)
                        .filter(Boolean)
                        .join(", ") || "Audience segments"}
                </dd>
                <dt className="col-span-4 text-[#9ca3af]">Exclude segments</dt>
                <dd className="col-span-8 text-[#374151]">
                  {campaign.excludeSegmentIds.length > 0
                    ? campaign.excludeSegmentIds
                        .map((sid) => state.segments.find((s) => s.id === sid)?.name)
                        .filter(Boolean)
                        .join(", ")
                    : "—"}
                </dd>
                <dt className="col-span-4 text-[#9ca3af]">Holdout</dt>
                <dd className="col-span-8 text-[#111827]">
                  {campaign.holdoutEnabled ? `On (${campaign.holdoutPercent}%)` : "Off"}
                </dd>
              </dl>
            </div>

            {/* Schedule */}
            <div className="pt-4 border-t border-[#f3f4f6]">
              <h3 className="text-[13.5px] font-semibold text-[#111827] mb-3">Schedule</h3>
              <dl className="grid grid-cols-12 gap-y-2.5 text-[13px]">
                <dt className="col-span-4 text-[#9ca3af]">Sending channel</dt>
                <dd className="col-span-8 text-[#111827] font-medium">{channel?.name ?? "—"}</dd>
                <dt className="col-span-4 text-[#9ca3af]">Schedule</dt>
                <dd className="col-span-8 text-[#111827]">
                  {campaign.scheduleMode === "send_now"
                    ? "Send now"
                    : campaign.scheduleMode === "recurring"
                    ? `Recurring · ${campaign.recurringFrequency} ${campaign.scheduledTime}`
                    : `Scheduled · ${campaign.scheduledDate} ${campaign.scheduledTime}`}
                </dd>
                <dt className="col-span-4 text-[#9ca3af]">Enable paid broadcast when eligible</dt>
                <dd className="col-span-8 text-[#111827]">
                  {campaign.paidBroadcast ? "When eligible" : "Off"}
                </dd>
              </dl>
            </div>

            {/* Conversion goal */}
            <div className="pt-4 border-t border-[#f3f4f6]">
              <h3 className="text-[13.5px] font-semibold text-[#111827] mb-2">Conversion goal</h3>
              <p className="text-[13px] text-[#6b7280]">
                {campaign.trackConversions
                  ? `Event: ${campaign.conversionEvent || "Not selected"} · Attribution window: ${campaign.attributionWindowDays} days`
                  : "No conversion goal"}
              </p>
            </div>
          </div>

          {/* Right Content Preview card */}
          <div className="lg:col-span-4 rounded-xl border border-[#eceef2] bg-white p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h3 className="text-[13.5px] font-semibold text-[#111827]">Content</h3>
              <span className="text-[11.5px] text-[#9ca3af]">
                Content version {campaign.contentVersion}
              </span>
            </div>

            <div className="flex justify-center mb-4">
              {isOmnichannel(campaign) && campaign.steps?.[0] ? (
                <ChannelPreview
                  step={campaign.steps[0]}
                  accountName={state.channels.find((ch) => ch.id === campaign.steps?.[0]?.channelId)?.name ?? "Channel"}
                />
              ) : (
                <TelegramPreview
                  botName={channel?.name ?? "QA-Campaign-4"}
                  avatarLetter={channel?.avatarLetter ?? "Q"}
                  avatarColor={channel?.avatarColor ?? "#14b8a6"}
                  messageHtml={campaign.messageHtml}
                  mediaUrl={campaign.mediaUrl}
                  linkButtons={campaign.linkButtons}
                  timestamp="18:48"
                />
              )}
            </div>

            <dl className="space-y-2 pt-3 border-t border-[#f3f4f6] text-[12.5px]">
              {[
                { label: "Show link preview", on: campaign.showLinkPreview },
                { label: "Send silently", on: campaign.sendSilently },
                { label: "Protect content", on: campaign.protectContent },
                { label: "Add UTM parameters", on: campaign.addUtmParameters },
              ].map((opt) => (
                <div key={opt.label} className="flex items-center justify-between">
                  <dt className="text-[#6b7280]">{opt.label}</dt>
                  <dd className="font-medium text-[#111827]">{opt.on ? "On" : "Off"}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}

      {/* TAB 3: ACTIVITY LOG */}
      {tab === "activity" && (
        <div className="rounded-xl border border-[#eceef2] bg-white overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f9fafb] border-b border-[#f0f1f5] text-[12px] font-medium text-[#6b7280]">
                <th className="py-2.5 px-4 w-[22%]">Time</th>
                <th className="py-2.5 px-4 w-[26%]">Action</th>
                <th className="py-2.5 px-4 w-[24%]">Operator</th>
                <th className="py-2.5 px-4 w-[28%]">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f3f4f6] text-[12.5px]">
              {campaign.activityLog.map((entry) => (
                <tr key={entry.id} className="hover:bg-[#fafbff]">
                  <td className="py-3 px-4 tabular-nums text-[#374151]">{entry.time}</td>
                  <td className="py-3 px-4 text-[#111827]">{entry.action}</td>
                  <td className="py-3 px-4 text-[#374151]">{entry.operator}</td>
                  <td className="py-3 px-4">
                    {entry.details.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {entry.details.map((d, idx) => (
                          <span
                            key={idx}
                            className="rounded bg-[#f3f4f6] px-2 py-0.5 text-[11.5px] text-[#4b5563]"
                          >
                            {d}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[#9ca3af]">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
