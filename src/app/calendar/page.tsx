"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Search, ChevronLeft, ChevronRight, Info } from "lucide-react";
import { useEngageLabStore } from "@/lib/engagelab-store";
import { CreateCampaignDrawer } from "@/components/create-campaign-drawer";
import { Campaign, CampaignStatus, ScheduleMode } from "@/lib/engagelab-types";
import { campaignEditHref, isOmnichannel, stepDate } from "@/lib/engagelab-omni";

type CalendarView = "Day" | "Week" | "Month" | "Year";

const STATUS_CHIP_COLORS: Record<CampaignStatus, string> = {
  completed: "bg-[#ecfdf3] text-[#15803d] border-l-[#16a34a]",
  scheduled: "bg-[#eef0ff] text-[#4c58e8] border-l-[#5e6bfa]",
  sending: "bg-[#eef0ff] text-[#4c58e8] border-l-[#5e6bfa]",
  in_progress: "bg-[#eff6ff] text-[#1d4ed8] border-l-[#2563eb]",
  paused: "bg-[#fffbeb] text-[#b45309] border-l-[#f59e0b]",
  failed: "bg-[#fef2f2] text-[#b91c1c] border-l-[#ef4444]",
  stopped: "bg-[#f3f4f6] text-[#4b5563] border-l-[#9ca3af]",
  draft: "bg-[#f9fafb] text-[#6b7280] border-l-[#d1d5db]",
  needs_attention: "bg-[#fffbeb] text-[#b45309] border-l-[#f59e0b]",
};

interface CalendarEvent {
  key: string;
  campaign: Campaign;
  dateStr: string;
  time: string;
  label: string;
  href: string;
}

export default function CalendarPage() {
  const { state } = useEngageLabStore();
  const [view, setView] = useState<CalendarView>("Month");
  const [year, setYear] = useState(2026);
  const [month, setMonth] = useState(11); // 0-indexed: 11 = December
  const [selectedDay, setSelectedDay] = useState(24);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | CampaignStatus>("all");
  const [channelFilter, setChannelFilter] = useState<string>("all");
  const [modeFilter, setModeFilter] = useState<"all" | ScheduleMode>("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [createDate, setCreateDate] = useState<string | undefined>(undefined);

  const filteredCampaigns = useMemo(() => {
    return state.campaigns.filter((c) => {
      if (search.trim() && !c.name.toLowerCase().includes(search.trim().toLowerCase())) return false;
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (channelFilter !== "all") {
        const used = isOmnichannel(c)
          ? (c.steps ?? []).some((s) => s.channelId === channelFilter)
          : c.channelId === channelFilter;
        if (!used) return false;
      }
      if (modeFilter !== "all" && c.scheduleMode !== modeFilter) return false;
      return true;
    });
  }, [state.campaigns, search, statusFilter, channelFilter, modeFilter]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    const push = (event: CalendarEvent) => {
      const list = map.get(event.dateStr) ?? [];
      list.push(event);
      map.set(event.dateStr, list);
    };
    for (const c of filteredCampaigns) {
      const href = c.status === "draft" ? campaignEditHref(c) : `/campaign/${c.id}`;
      if (isOmnichannel(c) && (c.steps ?? []).length > 0) {
        for (const step of c.steps ?? []) {
          push({
            key: `${c.id}-${step.id}`,
            campaign: c,
            dateStr: stepDate(c, step),
            time: step.scheduledTime,
            label: `${c.name} · ${step.kind === "follow_up" ? "Follow-up" : "Primary"} · ${step.name}`,
            href,
          });
        }
      } else {
        push({
          key: c.id,
          campaign: c,
          dateStr: c.scheduledDate || c.createdAt.slice(0, 10),
          time: c.scheduledTime,
          label: c.name,
          href,
        });
      }
    }
    return map;
  }, [filteredCampaigns]);

  // Build Month Grid (5 weeks = 35 cells)
  const monthCells = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay(); // 0 = Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();
    const cells: { dateStr: string; day: number; inMonth: boolean }[] = [];

    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const m = month === 0 ? 12 : month;
      const y = month === 0 ? year - 1 : year;
      cells.push({
        dateStr: `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
        day: d,
        inMonth: false,
      });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        dateStr: `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
        day: d,
        inMonth: true,
      });
    }
    let nextD = 1;
    while (cells.length < 35) {
      const m = month === 11 ? 1 : month + 2;
      const y = month === 11 ? year + 1 : year;
      cells.push({
        dateStr: `${y}-${String(m).padStart(2, "0")}-${String(nextD).padStart(2, "0")}`,
        day: nextD,
        inMonth: false,
      });
      nextD++;
    }
    return cells;
  }, [year, month]);

  const monthLabel = `${year}-${String(month + 1).padStart(2, "0")}`;

  const stepMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  const openCreateOnDate = (dateStr: string) => {
    setCreateDate(dateStr);
    setCreateOpen(true);
  };

  return (
    <div className="px-6 py-5 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-[20px] font-semibold text-[#111827] tracking-[-0.015em]">Calendar</h1>
        <button
          type="button"
          onClick={() => {
            setCreateDate(undefined);
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#5e6bfa] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#4c58e8]"
        >
          <Plus className="h-4 w-4" />
          Create
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-[195px]">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by campaig..."
            className="w-full rounded-lg border border-[#e5e7eb] pl-3 pr-8 py-1.5 text-[12.5px] focus:border-[#5e6bfa] focus:outline-none"
          />
          <Search className="h-3.5 w-3.5 text-[#9ca3af] absolute right-2.5 top-1/2 -translate-y-1/2" />
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "all" | CampaignStatus)}
          className="rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[12.5px] text-[#374151]"
        >
          <option value="all">All statuses</option>
          <option value="completed">Completed</option>
          <option value="scheduled">Scheduled</option>
          <option value="stopped">Stopped</option>
          <option value="draft">Draft</option>
        </select>

        <select
          aria-label="Filter by channel"
          value={channelFilter}
          onChange={(e) => setChannelFilter(e.target.value)}
          className="rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[12.5px] text-[#374151]"
        >
          <option value="all">All channels</option>
          {state.channels.map((ch) => (
            <option key={ch.id} value={ch.id}>
              {ch.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by send mode"
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value as "all" | ScheduleMode)}
          className="rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[12.5px] text-[#374151]"
        >
          <option value="all">All send modes</option>
          <option value="send_now">Send now</option>
          <option value="scheduled">Scheduled</option>
          <option value="recurring">Recurring</option>
        </select>
      </div>

      {/* Calendar Card */}
      <div className="rounded-xl border border-[#eceef2] bg-white overflow-hidden">
        {/* Calendar Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#f0f1f5]">
          <div className="flex items-center gap-3">
            <span className="text-[15px] font-semibold text-[#111827] tabular-nums">{monthLabel}</span>
            <span className="text-[12px] text-[#9ca3af]">
              Organization time zone {state.orgTimezone}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => stepMonth(-1)}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-[#e5e7eb] text-[#4b5563] hover:bg-[#f9fafb]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setYear(2026);
                  setMonth(11);
                  setSelectedDay(24);
                }}
                className="rounded-md border border-[#e5e7eb] px-2.5 py-1 text-[12px] font-medium text-[#374151] hover:bg-[#f9fafb]"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => stepMonth(1)}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-[#e5e7eb] text-[#4b5563] hover:bg-[#f9fafb]"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="inline-flex rounded-lg bg-[#f3f4f6] p-0.5 text-[12px]">
              {(["Day", "Week", "Month", "Year"] as CalendarView[]).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setView(v)}
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    view === v
                      ? "bg-white font-medium text-[#111827] shadow-2xs"
                      : "text-[#6b7280] hover:text-[#111827]"
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* MONTH VIEW */}
        {view === "Month" && (
          <div>
            <div className="grid grid-cols-7 border-b border-[#f0f1f5] bg-[#fafafa] text-[11.5px] font-medium text-[#6b7280]">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d} className="px-2.5 py-2">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 divide-x divide-y divide-[#f0f1f5]">
              {monthCells.map((cell) => {
                const items = eventsByDate.get(cell.dateStr) ?? [];
                const isToday = cell.dateStr === "2026-12-24";
                return (
                  <div
                    key={cell.dateStr}
                    onDoubleClick={() => openCreateOnDate(cell.dateStr)}
                    className={`min-h-[108px] p-1.5 transition-colors ${
                      !cell.inMonth
                        ? "bg-[#f9fafb] text-[#9ca3af]"
                        : isToday
                        ? "bg-[#f6f7ff]"
                        : "bg-white hover:bg-[#fcfcfd]"
                    }`}
                  >
                    <div className="mb-1">
                      <span
                        className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11.5px] ${
                          isToday
                            ? "bg-[#5e6bfa] font-semibold text-white"
                            : "text-[#4b5563]"
                        }`}
                      >
                        {cell.day}
                      </span>
                    </div>

                    <div className="space-y-1">
                      {items.slice(0, 3).map((ev) => (
                        <Link
                          key={ev.key}
                          href={ev.href}
                          className={`block truncate rounded px-1.5 py-0.5 text-[11px] border-l-2 hover:opacity-85 transition-opacity ${
                            STATUS_CHIP_COLORS[ev.campaign.status]
                          }`}
                        >
                          <span className="font-semibold mr-1 tabular-nums">{ev.time}</span>
                          <span>{ev.label}</span>
                        </Link>
                      ))}
                      {items.length > 3 && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDay(cell.day);
                            setView("Day");
                          }}
                          className="text-[11px] font-medium text-[#5e6bfa] pl-1 hover:underline"
                        >
                          {items.length - 3} more
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* WEEK VIEW */}
        {view === "Week" && (
          <div className="grid grid-cols-7 divide-x divide-[#f0f1f5] min-h-[380px]">
            {[20, 21, 22, 23, 24, 25, 26].map((dayNum, idx) => {
              const dateStr = `2026-12-${String(dayNum).padStart(2, "0")}`;
              const items = eventsByDate.get(dateStr) ?? [];
              const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
              return (
                <div
                  key={dateStr}
                  onDoubleClick={() => openCreateOnDate(dateStr)}
                  className={`p-2.5 ${dayNum === 24 ? "bg-[#f6f7ff]" : "bg-white"}`}
                >
                  <div className="text-[12px] font-semibold text-[#111827] mb-2">
                    {dayNames[idx]} 12/{dayNum}
                  </div>
                  <div className="space-y-1.5">
                    {items.length === 0 ? (
                      <div className="text-[11px] text-[#9ca3af]">No campaigns</div>
                    ) : (
                      items.map((ev) => (
                        <Link
                          key={ev.key}
                          href={ev.href}
                          className={`block rounded p-1.5 text-[11.5px] border-l-2 ${STATUS_CHIP_COLORS[ev.campaign.status]}`}
                        >
                          <div className="font-semibold tabular-nums">{ev.time}</div>
                          <div className="truncate">{ev.label}</div>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* DAY VIEW */}
        {view === "Day" && (
          <div className="p-5 min-h-[340px]">
            <div className="text-[13.5px] font-semibold text-[#111827] mb-3">
              {year}-{String(month + 1).padStart(2, "0")}-{String(selectedDay).padStart(2, "0")}
            </div>
            <div className="space-y-2">
              {(eventsByDate.get(`${year}-${String(month + 1).padStart(2, "0")}-${String(selectedDay).padStart(2, "0")}`) ?? []).map((ev) => (
                <Link
                  key={ev.key}
                  href={ev.href}
                  className={`flex items-center justify-between rounded-lg p-3 border-l-4 ${STATUS_CHIP_COLORS[ev.campaign.status]}`}
                >
                  <div>
                    <div className="text-[13px] font-semibold">{ev.label}</div>
                    <div className="text-[11.5px] opacity-80">{ev.campaign.code} · {ev.time}</div>
                  </div>
                  <span className="text-[12px] font-medium capitalize">{ev.campaign.status}</span>
                </Link>
              ))}
              {(eventsByDate.get(`${year}-${String(month + 1).padStart(2, "0")}-${String(selectedDay).padStart(2, "0")}`) ?? []).length === 0 && (
                <div className="py-12 text-center text-[13px] text-[#9ca3af]">
                  No campaigns scheduled for this day.
                </div>
              )}
            </div>
          </div>
        )}

        {/* YEAR VIEW */}
        {view === "Year" && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4">
            {["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map(
              (mName, idx) => {
                const count = filteredCampaigns.filter((c) =>
                  (c.scheduledDate || c.createdAt).startsWith(`${year}-${String(idx + 1).padStart(2, "0")}`)
                ).length;
                return (
                  <button
                    key={mName}
                    type="button"
                    onClick={() => {
                      setMonth(idx);
                      setView("Month");
                    }}
                    className={`rounded-xl border p-3.5 text-left transition-colors ${
                      idx === month
                        ? "border-[#5e6bfa] bg-[#fafbff]"
                        : "border-[#eceef2] hover:bg-[#f9fafb]"
                    }`}
                  >
                    <div className="text-[13px] font-semibold text-[#111827]">{mName} {year}</div>
                    <div className="mt-1 text-[12px] text-[#6b7280]">{count} campaigns</div>
                  </button>
                );
              }
            )}
          </div>
        )}

        {/* Legend Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t border-[#f0f1f5] bg-[#fafafa] text-[11.5px] text-[#6b7280]">
          <div className="flex flex-wrap items-center gap-4">
            {[
              { label: "Planned", color: "border border-dashed border-[#9ca3af]" },
              { label: "Sending", color: "bg-[#5e6bfa]" },
              { label: "Completed", color: "bg-[#16a34a]" },
              { label: "Paused", color: "bg-[#f59e0b]" },
              { label: "Failed", color: "bg-[#ef4444]" },
              { label: "Stopped", color: "bg-[#9ca3af]" },
            ].map((item) => (
              <span key={item.label} className="inline-flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${item.color}`} />
                {item.label}
              </span>
            ))}
          </div>
          <span className="inline-flex items-center gap-1 text-[#9ca3af]">
            <span>Double-click empty space to create a campaign</span>
            <Info className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>

      <CreateCampaignDrawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        defaultDate={createDate}
      />
    </div>
  );
}
