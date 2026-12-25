"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Copy,
  Filter,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  ChevronDown,
} from "lucide-react";
import { useEngageLabStore } from "@/lib/engagelab-store";
import { CampaignStatusBadge, TelegramPlaneIcon } from "@/components/status-badge";
import { CreateCampaignDrawer } from "@/components/create-campaign-drawer";
import { Campaign, ScheduleMode } from "@/lib/engagelab-types";
import { campaignEditHref, isOmnichannel, uniqueChannelTypes } from "@/lib/engagelab-omni";
import { CampaignKindBadge, ChannelIcon } from "@/components/channel-icons";

type StatusTab = "all" | "needs_attention" | "in_progress" | "scheduled" | "drafts" | "ended";

export default function CampaignListPage() {
  const router = useRouter();
  const {
    state,
    copyCampaign,
    deleteCampaign,
    showToast,
    pauseCampaign,
    resumeCampaign,
    stopCampaign,
    retryCampaign,
    cancelSchedule,
  } = useEngageLabStore();

  const [activeTab, setActiveTab] = useState<StatusTab>("all");
  const [search, setSearch] = useState("");
  const [selectedTag, setSelectedTag] = useState<string>("all");
  const [selectedChannel, setSelectedChannel] = useState<string>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [scheduleFilter, setScheduleFilter] = useState<"all" | ScheduleMode>("all");
  const [scheduleDropdownOpen, setScheduleDropdownOpen] = useState(false);
  const [sortBy, setSortBy] = useState<"updated" | "created" | "name">("updated");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [goToInput, setGoToInput] = useState("");
  const [openMoreId, setOpenMoreId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [kindFilter, setKindFilter] = useState<"all" | "single" | "omnichannel">("all");
  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  const allTags = useMemo(() => {
    const s = new Set<string>();
    state.campaigns.forEach((c) => c.tags.forEach((t) => s.add(t)));
    return Array.from(s).sort();
  }, [state.campaigns]);

  const counts = useMemo(() => {
    const all = state.campaigns.length;
    const needsAttention = state.campaigns.filter((c) => c.status === "needs_attention").length;
    const inProgress = state.campaigns.filter((c) => c.status === "in_progress").length;
    const scheduled = state.campaigns.filter((c) => c.status === "scheduled").length;
    const drafts = state.campaigns.filter((c) => c.status === "draft").length;
    const ended = state.campaigns.filter((c) => c.status === "completed" || c.status === "stopped").length;
    return { all, needsAttention, inProgress, scheduled, drafts, ended };
  }, [state.campaigns]);

  const filtered = useMemo(() => {
    return state.campaigns
      .filter((c) => {
        if (activeTab === "needs_attention" && c.status !== "needs_attention") return false;
        if (activeTab === "in_progress" && c.status !== "in_progress") return false;
        if (activeTab === "scheduled" && c.status !== "scheduled") return false;
        if (activeTab === "drafts" && c.status !== "draft") return false;
        if (activeTab === "ended" && c.status !== "completed" && c.status !== "stopped") return false;

        if (search.trim()) {
          const q = search.trim().toLowerCase();
          if (
            !c.name.toLowerCase().includes(q) &&
            !c.code.toLowerCase().includes(q) &&
            !c.id.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        if (selectedTag !== "all" && !c.tags.includes(selectedTag)) return false;
        if (kindFilter === "single" && isOmnichannel(c)) return false;
        if (kindFilter === "omnichannel" && !isOmnichannel(c)) return false;
        if (selectedChannel !== "all") {
          const used = isOmnichannel(c)
            ? (c.steps ?? []).some((s) => s.channelId === selectedChannel)
            : c.channelId === selectedChannel;
          if (!used) return false;
        }
        if (scheduleFilter !== "all" && c.scheduleMode !== scheduleFilter) return false;
        if (dateFrom && c.createdAt.slice(0, 10) < dateFrom) return false;
        if (dateTo && c.createdAt.slice(0, 10) > dateTo) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "name") return a.name.localeCompare(b.name);
        if (sortBy === "created") return b.createdAt.localeCompare(a.createdAt);
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [state.campaigns, activeTab, search, selectedTag, selectedChannel, scheduleFilter, dateFrom, dateTo, sortBy, kindFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const getChannelName = (channelId: string | null) => {
    if (!channelId) return null;
    return state.channels.find((ch) => ch.id === channelId)?.name ?? null;
  };

  const getAudienceLabel = (c: Campaign) => {
    if (!c.channelId && c.includeSegmentIds.length === 0) return "—";
    if (c.audienceMode === "followers") return "Channel followers";
    const names = c.includeSegmentIds
      .map((id) => state.segments.find((s) => s.id === id)?.name)
      .filter(Boolean);
    return names.length > 0 ? names.join(", ") : "Audience segments";
  };

  const handleCopyId = (code: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    showToast(`Copied ID ${code}`, "success");
  };

  const tabs: { key: StatusTab; label: string; count?: number }[] = [
    { key: "all", label: "All", count: counts.all },
    { key: "needs_attention", label: "Needs attention", count: counts.needsAttention || undefined },
    { key: "in_progress", label: "In progress", count: counts.inProgress || undefined },
    { key: "scheduled", label: "Scheduled", count: counts.scheduled || undefined },
    { key: "drafts", label: "Drafts", count: counts.drafts || undefined },
    { key: "ended", label: "Ended", count: counts.ended || undefined },
  ];

  return (
    <div className="flex flex-col min-h-[calc(100vh-16px)] px-6 py-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-[20px] font-semibold text-[#111827] tracking-[-0.015em]">Campaign</h1>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#5e6bfa] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#4c58e8] transition-colors shadow-xs"
        >
          <Plus className="h-4 w-4" />
          Create
        </button>
      </div>

      {/* Status Tabs */}
      <div className="flex items-center gap-5 border-b border-[#f0f1f5] mb-3.5">
        {tabs.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveTab(tab.key);
                setPage(1);
              }}
              className={`relative pb-2.5 text-[13px] transition-colors inline-flex items-center gap-1.5 ${
                active
                  ? "font-semibold text-[#111827]"
                  : "font-normal text-[#6b7280] hover:text-[#111827]"
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="rounded bg-[#f3f4f6] px-1.5 py-0.5 text-[11px] font-medium text-[#6b7280] leading-none">
                  {tab.count}
                </span>
              )}
              {active && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#111827] rounded-full" />
              )}
            </button>
          );
        })}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap xl:flex-nowrap items-center justify-between gap-2 mb-4">
        <div className="flex flex-wrap items-center gap-2">
          {/* Search */}
          <div className="relative w-[180px]">
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by campaign name or..."
              className="w-full rounded-lg border border-[#e5e7eb] bg-white pl-3 pr-8 py-1.5 text-[12.5px] text-[#111827] placeholder:text-[#9ca3af] focus:border-[#5e6bfa] focus:outline-none"
            />
            <Search className="h-3.5 w-3.5 text-[#9ca3af] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* All tags */}
          <select
            aria-label="Filter by tag"
            value={selectedTag}
            onChange={(e) => {
              setSelectedTag(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-[#e5e7eb] bg-white px-2 py-1.5 text-[12.5px] text-[#374151] max-w-[115px] focus:border-[#5e6bfa] focus:outline-none"
          >
            <option value="all">All tags</option>
            {allTags.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by campaign type"
            value={kindFilter}
            onChange={(e) => {
              setKindFilter(e.target.value as typeof kindFilter);
              setPage(1);
            }}
            className="rounded-lg border border-[#e5e7eb] bg-white px-2 py-1.5 text-[12.5px] text-[#374151] focus:border-[#5e6bfa] focus:outline-none"
          >
            <option value="all">All types</option>
            <option value="single">Single-channel</option>
            <option value="omnichannel">Omnichannel</option>
          </select>

          {/* All channels */}
          <select
            aria-label="Filter by channel"
            value={selectedChannel}
            onChange={(e) => {
              setSelectedChannel(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-[#e5e7eb] bg-white px-2 py-1.5 text-[12.5px] text-[#374151] max-w-[138px] focus:border-[#5e6bfa] focus:outline-none"
          >
            <option value="all">All channels</option>
            {state.channels.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {ch.name}
              </option>
            ))}
          </select>

          {/* Date range */}
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1 text-[12px] text-[#6b7280]">
            <input
              type="date"
              aria-label="Created from"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="bg-transparent text-[11.5px] text-[#374151] focus:outline-none w-[94px]"
            />
            <span className="text-[#9ca3af]">→</span>
            <input
              type="date"
              aria-label="Created to"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="bg-transparent text-[11.5px] text-[#374151] focus:outline-none w-[94px]"
            />
            <CalendarIcon className="h-3.5 w-3.5 text-[#9ca3af] shrink-0" />
          </div>
        </div>

        {/* Sort */}
        <select
          aria-label="Sort campaigns"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="rounded-lg border border-transparent hover:border-[#e5e7eb] bg-transparent px-2 py-1.5 text-[12.5px] text-[#4b5563] focus:outline-none cursor-pointer"
        >
          <option value="updated">Most recently updated</option>
          <option value="created">Newest created</option>
          <option value="name">Name (A–Z)</option>
        </select>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-x-auto rounded-lg border border-[#f0f1f5]">
        <table className="w-full text-left border-collapse min-w-[920px]">
          <thead>
            <tr className="bg-[#f9fafb] border-b border-[#f0f1f5] text-[12px] font-medium text-[#6b7280]">
              <th className="py-2.5 pl-4 pr-3 w-[23%]">Name</th>
              <th className="py-2.5 px-3 w-[12%]">Status</th>
              <th className="py-2.5 px-3 w-[18%]">Channel &amp; audience</th>
              <th className="py-2.5 px-3 w-[13%] relative">
                <button
                  type="button"
                  onClick={() => setScheduleDropdownOpen((v) => !v)}
                  className={`inline-flex items-center gap-1 hover:text-[#111827] ${
                    scheduleFilter !== "all" ? "text-[#5e6bfa] font-semibold" : ""
                  }`}
                >
                  <span>Schedule</span>
                  <Filter className="h-3 w-3" />
                </button>
                {scheduleDropdownOpen && (
                  <div className="absolute left-2 top-full mt-1 w-40 rounded-lg bg-white border border-[#e5e7eb] shadow-lg py-1 z-30 font-normal">
                    {(
                      [
                        { value: "all", label: "All send modes" },
                        { value: "send_now", label: "Send now" },
                        { value: "scheduled", label: "Scheduled" },
                        { value: "recurring", label: "Recurring" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setScheduleFilter(opt.value);
                          setScheduleDropdownOpen(false);
                          setPage(1);
                        }}
                        className={`w-full text-left px-3 py-1.5 text-[12.5px] hover:bg-[#f3f4f6] ${
                          scheduleFilter === opt.value
                            ? "text-[#5e6bfa] font-medium bg-[#eef0ff]/50"
                            : "text-[#374151]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </th>
              <th className="py-2.5 px-3 text-right w-[9%]">Users sent</th>
              <th className="py-2.5 px-3 text-right w-[10%]">Conversion rate</th>
              <th className="py-2.5 px-3 text-right w-[6%]">Cost</th>
              <th className="py-2.5 pl-3 pr-4 w-[11%]">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f3f4f6] text-[13px]">
            {paginated.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-[13px] text-[#9ca3af]">
                  No campaigns match the current filters.
                </td>
              </tr>
            ) : (
              paginated.map((c) => {
                const chName = getChannelName(c.channelId);
                const audienceLabel = getAudienceLabel(c);
                const isDraft = c.status === "draft";
                const omni = isOmnichannel(c);
                const expanded = expandedIds.includes(c.id);
                return (
                  <React.Fragment key={c.id}>
                  <tr
                    className="hover:bg-[#fafbff] transition-colors group"
                  >
                    {/* Name + copyable ID */}
                    <td className="py-3 pl-4 pr-3">
                      <div className="flex items-start gap-1.5">
                        {omni && (
                          <button
                            type="button"
                            aria-label="Expand steps"
                            onClick={() =>
                              setExpandedIds((prev) =>
                                prev.includes(c.id) ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                              )
                            }
                            className="mt-0.5 text-[#6b7280]"
                          >
                            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${expanded ? "" : "-rotate-90"}`} />
                          </button>
                        )}
                        <div>
                      <Link
                        href={isDraft ? campaignEditHref(c) : `/campaign/${c.id}`}
                        className="font-medium text-[#111827] hover:text-[#5e6bfa] transition-colors line-clamp-1"
                      >
                        {c.name}
                      </Link>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#9ca3af]">
                        <CampaignKindBadge kind={c.kind} />
                        <span>{c.code}</span>
                        <button
                          type="button"
                          title="Copy campaign ID"
                          onClick={(e) => handleCopyId(c.code, e)}
                          className="opacity-0 group-hover:opacity-100 hover:text-[#5e6bfa] transition-opacity"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                        </div>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-3 px-3">
                      <CampaignStatusBadge status={c.status} stoppedPercent={c.stoppedPercent} />
                    </td>

                    {/* Channel & audience */}
                    <td className="py-3 px-3">
                      {omni ? (
                        <div className="flex flex-col">
                          <div className="inline-flex items-center gap-1 text-[13px] text-[#1f2937]">
                            {uniqueChannelTypes(c).map((t) => (
                              <ChannelIcon key={t} type={t} className="h-3.5 w-3.5" />
                            ))}
                            <span className="truncate max-w-[160px]">
                              {uniqueChannelTypes(c).length} channel{uniqueChannelTypes(c).length === 1 ? "" : "s"} · {(c.steps ?? []).length} step{(c.steps ?? []).length === 1 ? "" : "s"}
                            </span>
                          </div>
                          <span className="text-[11.5px] text-[#9ca3af] truncate max-w-[175px]">
                            {audienceLabel}
                          </span>
                        </div>
                      ) : chName ? (
                        <div className="flex flex-col">
                          <div className="inline-flex items-center gap-1.5 text-[13px] text-[#1f2937]">
                            <TelegramPlaneIcon className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate max-w-[160px]">{chName}</span>
                          </div>
                          <span className="text-[11.5px] text-[#9ca3af] pl-5 truncate max-w-[175px]">
                            {audienceLabel}
                          </span>
                        </div>
                      ) : (
                        <div className="flex flex-col text-[#9ca3af]">
                          <span>—</span>
                          <span className="text-[11.5px]">—</span>
                        </div>
                      )}
                    </td>

                    {/* Schedule */}
                    <td className="py-3 px-3">
                      {c.scheduleMode === "send_now" ? (
                        <span className="text-[#374151]">Send now</span>
                      ) : c.scheduleMode === "recurring" ? (
                        <div className="flex flex-col">
                          <span className="text-[#374151]">Recurring</span>
                          <span className="text-[11.5px] text-[#9ca3af]">
                            {c.recurringFrequency} {c.scheduledTime}
                          </span>
                        </div>
                      ) : (
                        <div className="flex flex-col">
                          <span className="text-[#374151]">Scheduled</span>
                          <span className="text-[11.5px] text-[#9ca3af]">
                            {c.scheduledDate.slice(5)} {c.scheduledTime}
                          </span>
                        </div>
                      )}
                    </td>

                    {/* Users sent */}
                    <td className="py-3 px-3 text-right tabular-nums text-[#374151]">
                      {c.sentCount !== null ? c.sentCount.toLocaleString() : "—"}
                    </td>

                    {/* Conversion rate */}
                    <td className="py-3 px-3 text-right tabular-nums text-[#374151]">
                      {c.conversionRate !== null ? `${c.conversionRate.toFixed(1)}%` : "—"}
                    </td>

                    {/* Cost */}
                    <td className="py-3 px-3 text-right tabular-nums text-[#374151]">
                      {c.cost ?? "—"}
                    </td>

                    {/* Actions */}
                    <td className="py-3 pl-3 pr-4">
                      {isDraft ? (
                        <div className="flex items-center gap-2.5 text-[12.5px] relative">
                          <Link
                            href={campaignEditHref(c)}
                            className="text-[#5e6bfa] hover:text-[#4c58e8] font-medium"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => deleteCampaign(c.id)}
                            className="text-[#6b7280] hover:text-red-600"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            aria-label="More actions"
                            onClick={() => setOpenMoreId(openMoreId === c.id ? null : c.id)}
                            className="rounded p-0.5 text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827]"
                          >
                            <MoreVertical className="h-3.5 w-3.5" />
                          </button>
                          {openMoreId === c.id && (
                            <div className="absolute right-0 top-full mt-1 w-28 rounded-lg bg-white border border-[#e5e7eb] shadow-lg py-1 z-30">
                              <button
                                type="button"
                                onClick={() => {
                                  copyCampaign(c.id);
                                  setOpenMoreId(null);
                                }}
                                className="w-full text-left px-3 py-1.5 text-[12.5px] text-[#374151] hover:bg-[#f3f4f6]"
                              >
                                Copy
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
                          <Link
                            href={`/campaign/${c.id}`}
                            className="text-[#5e6bfa] hover:text-[#4c58e8] font-medium"
                          >
                            Report
                          </Link>
                          {(c.status === "scheduled" || c.status === "paused") && (
                            <Link href={campaignEditHref(c)} className="text-[#5e6bfa] font-medium">
                              Edit
                            </Link>
                          )}
                          {c.status === "scheduled" && (
                            <button type="button" onClick={() => cancelSchedule(c.id)} className="text-[#6b7280]">
                              Cancel
                            </button>
                          )}
                          {c.status === "in_progress" && (
                            <button type="button" onClick={() => pauseCampaign(c.id)} className="text-[#6b7280]">
                              Pause
                            </button>
                          )}
                          {c.status === "paused" && (
                            <button type="button" onClick={() => resumeCampaign(c.id)} className="text-[#5e6bfa]">
                              Resume
                            </button>
                          )}
                          {(c.status === "sending" || c.status === "in_progress" || c.status === "paused" || c.status === "scheduled") && (
                            <button type="button" onClick={() => stopCampaign(c.id)} className="text-[#6b7280]">
                              Stop
                            </button>
                          )}
                          {c.status === "failed" && (
                            <button type="button" onClick={() => retryCampaign(c.id)} className="text-[#5e6bfa]">
                              Retry
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              const dup = copyCampaign(c.id);
                              if (dup) router.push(campaignEditHref(dup));
                            }}
                            className="text-[#5e6bfa] hover:text-[#4c58e8] font-medium"
                          >
                            Copy
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                  {omni && expanded && (c.steps ?? []).map((step) => (
                    <tr key={step.id} className="bg-[#fafbff] text-[12.5px]">
                      <td className="py-2 pl-10 pr-3 text-[#374151]">{step.name}</td>
                      <td className="py-2 px-3 capitalize text-[#6b7280]">{step.status.replace("_", " ")}</td>
                      <td className="py-2 px-3">
                        <span className="inline-flex items-center gap-1.5">
                          <ChannelIcon type={step.channelType} className="h-3.5 w-3.5" />
                          {step.channelType}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-[#6b7280]">
                        {step.kind === "follow_up" ? "Follow-up" : "Primary"} · Day {step.dayOffset + 1}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums">{step.sentCount ?? "—"}</td>
                      <td className="py-2 px-3 text-right tabular-nums">
                        {step.convertedCount !== null && step.sentCount
                          ? `${((step.convertedCount / step.sentCount) * 100).toFixed(1)}%`
                          : "—"}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums">{step.cost ?? "—"}</td>
                      <td className="py-2 pl-3 pr-4">
                        <Link href={`/campaign/${c.id}`} className="text-[#5e6bfa] font-medium">
                          Report
                        </Link>
                      </td>
                    </tr>
                  ))}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 text-[12.5px] text-[#6b7280]">
        <div>{filtered.length} in total</div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#e5e7eb] text-[#6b7280] hover:bg-[#f3f4f6] disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPage(p)}
              className={`flex h-7 min-w-[28px] items-center justify-center rounded-md px-2 text-[12.5px] font-medium transition-colors ${
                safePage === p
                  ? "bg-[#5e6bfa] text-white"
                  : "text-[#4b5563] hover:bg-[#f3f4f6]"
              }`}
            >
              {p}
            </button>
          ))}

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#e5e7eb] text-[#6b7280] hover:bg-[#f3f4f6] disabled:opacity-40"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>

          <select
            aria-label="Items per page"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="rounded-md border border-[#e5e7eb] bg-white px-2 py-1 text-[12px] text-[#374151]"
          >
            <option value={10}>10 / page</option>
            <option value={20}>20 / page</option>
            <option value={50}>50 / page</option>
          </select>

          <div className="inline-flex items-center gap-1.5">
            <span>Go to</span>
            <input
              type="number"
              min={1}
              max={totalPages}
              value={goToInput}
              onChange={(e) => setGoToInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const n = parseInt(goToInput, 10);
                  if (!Number.isNaN(n) && n >= 1 && n <= totalPages) {
                    setPage(n);
                  }
                  setGoToInput("");
                }
              }}
              className="w-12 rounded-md border border-[#e5e7eb] px-2 py-1 text-[12px] text-[#111827] focus:border-[#5e6bfa] focus:outline-none"
            />
          </div>
        </div>
      </div>

      <CreateCampaignDrawer open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
