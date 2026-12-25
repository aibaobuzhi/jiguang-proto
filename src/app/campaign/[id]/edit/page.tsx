"use client";

import React, { useState, useRef, useMemo, use, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Pencil,
  Copy,
  Check,
  ChevronDown,
  ChevronRight,
  RefreshCw,
  Plus,
  Trash2,
  X,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Code,
  Link2,
  Search,
  AlertCircle,
  CheckCircle2,
  Info,
  Send,
} from "lucide-react";
import { useEngageLabStore } from "@/lib/engagelab-store";
import {
  CHANNEL_TYPES,
  CONVERSION_EVENTS,
  MESSAGE_VARIABLES,
  REVENUE_ATTRIBUTES,
} from "@/lib/engagelab-seed";
import { TelegramPlaneIcon } from "@/components/status-badge";
import { TelegramPreview } from "@/components/telegram-preview";
import { Campaign, RecurringFrequency, ScheduleMode } from "@/lib/engagelab-types";

const STEPS = [
  { num: 1, label: "Channel" },
  { num: 2, label: "Audience" },
  { num: 3, label: "Content" },
  { num: 4, label: "Schedule & conversion" },
  { num: 5, label: "Review" },
] as const;

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export default function CampaignWizardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { state, updateCampaign, submitCampaign, computeEstimate, showToast } = useEngageLabStore();

  const campaign = state.campaigns.find((c) => c.id === id) ?? state.campaigns.find((c) => c.status === "draft") ?? state.campaigns[0];

  useEffect(() => {
    if (campaign?.kind === "omnichannel") {
      router.replace(`/campaign/${campaign.id}/omni`);
    }
  }, [campaign, router]);

  const [step, setStep] = useState<number>(1);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(campaign?.name ?? "");

  // Dropdowns & popovers
  const [channelTypeOpen, setChannelTypeOpen] = useState(false);
  const [includeSegOpen, setIncludeSegOpen] = useState(false);
  const [excludeSegOpen, setExcludeSegOpen] = useState(false);
  const [segQuery, setSegQuery] = useState("");
  const [varPickerOpen, setVarPickerOpen] = useState(false);
  const [varQuery, setVarQuery] = useState("");
  const [showMediaInput, setShowMediaInput] = useState(Boolean(campaign?.mediaUrl));
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const [sendTestOpen, setSendTestOpen] = useState(false);
  const [testRecipient, setTestRecipient] = useState("@julie_qa_test");
  const [lastCalculated, setLastCalculated] = useState("18:48");
  const [preflightRunning, setPreflightRunning] = useState(false);
  const [passedExpanded, setPassedExpanded] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const estimate = useMemo(
    () => (campaign ? computeEstimate(campaign) : null),
    [campaign, computeEstimate]
  );

  if (!campaign || !estimate) {
    return (
      <div className="p-8 text-center">
        <p className="text-[14px] text-[#6b7280] mb-3">Draft campaign not found.</p>
        <Link href="/campaign" className="text-[#5e6bfa] text-[13px] font-medium hover:underline">
          Back to Campaign list
        </Link>
      </div>
    );
  }

  const selectedChannel = state.channels.find((ch) => ch.id === campaign.channelId);

  const patch = (partial: Partial<Campaign>) => {
    updateCampaign(campaign.id, partial);
  };

  const handleSaveDraft = () => {
    updateCampaign(campaign.id, { contentVersion: campaign.contentVersion + 1 }, "Saved draft");
    showToast("Draft saved", "success");
  };

  const handleRecalculate = () => {
    const now = new Date();
    const t = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    setLastCalculated(t);
    showToast("Audience estimate recalculated");
  };

  // HTML formatting helper
  const applyFormat = (openTag: string, closeTag: string) => {
    const el = textareaRef.current;
    const text = campaign.messageHtml;
    if (!el) {
      patch({ messageHtml: text + openTag + "text" + closeTag });
      return;
    }
    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? text.length;
    const selected = text.slice(start, end) || "text";
    const next = text.slice(0, start) + openTag + selected + closeTag + text.slice(end);
    patch({ messageHtml: next });
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + openTag.length, start + openTag.length + selected.length);
    }, 0);
  };

  const insertVariable = (varKey: string) => {
    const el = textareaRef.current;
    const token = `{{${varKey}}}`;
    const text = campaign.messageHtml;
    if (!el) {
      patch({ messageHtml: text + token });
    } else {
      const start = el.selectionStart ?? text.length;
      const end = el.selectionEnd ?? text.length;
      const next = text.slice(0, start) + token + text.slice(end);
      patch({ messageHtml: next });
    }
    setVarPickerOpen(false);
    setVarQuery("");
  };

  // Preflight checks for Step 5
  const preflightIssues: { id: string; message: string; fixStep: number }[] = [];
  const preflightPassed: string[] = [];

  if (!campaign.channelId) {
    preflightIssues.push({ id: "no-channel", message: "No sending channel selected", fixStep: 1 });
  } else {
    preflightPassed.push("Sending channel is connected and healthy");
  }

  if (campaign.audienceMode === "segments" && campaign.includeSegmentIds.length === 0) {
    preflightIssues.push({ id: "no-seg", message: "Select at least one audience segment", fixStep: 2 });
  } else if (estimate.estimatedRecipients === 0) {
    preflightIssues.push({ id: "zero-rec", message: "Estimated recipients is 0", fixStep: 2 });
  } else {
    preflightPassed.push(`Audience estimate ready (${estimate.estimatedRecipients} users)`);
  }

  if (!campaign.messageHtml.trim()) {
    preflightIssues.push({ id: "no-msg", message: "Message content is empty", fixStep: 3 });
  } else {
    preflightPassed.push("Message HTML syntax is valid");
  }

  const isScheduledInPast =
    campaign.scheduleMode === "scheduled" &&
    `${campaign.scheduledDate} ${campaign.scheduledTime}` < "2026-12-24 18:00";

  if (isScheduledInPast) {
    preflightIssues.push({
      id: "past-time",
      message: "Scheduled time is in the past",
      fixStep: 4,
    });
  } else {
    preflightPassed.push("Delivery schedule is valid");
  }

  const canConfirm = preflightIssues.length === 0 && confirmed;

  const handleRunPreflight = () => {
    setPreflightRunning(true);
    setTimeout(() => {
      setPreflightRunning(false);
      showToast(
        preflightIssues.length === 0
          ? "All pre-send checks passed"
          : `${preflightIssues.length} item(s) need attention`
      );
    }, 400);
  };

  const handleConfirmDelivery = () => {
    if (!canConfirm) return;
    const submitted = submitCampaign(campaign.id);
    if (submitted) {
      router.push(`/campaign/${submitted.id}`);
    }
  };

  const handleSendTest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!testRecipient.trim()) return;
    const now = new Date();
    const ts = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    patch({ testSentAt: ts });
    setSendTestOpen(false);
    showToast(`Test message sent to ${testRecipient}`, "success");
  };

  const toggleSegment = (field: "includeSegmentIds" | "excludeSegmentIds", segId: string) => {
    const current = campaign[field];
    const next = current.includes(segId)
      ? current.filter((x) => x !== segId)
      : [...current, segId];
    patch({ [field]: next });
  };

  const filteredSegments = state.segments.filter((s) =>
    s.name.toLowerCase().includes(segQuery.trim().toLowerCase())
  );

  const filteredVars = MESSAGE_VARIABLES.filter(
    (v) =>
      v.label.toLowerCase().includes(varQuery.trim().toLowerCase()) ||
      v.key.toLowerCase().includes(varQuery.trim().toLowerCase())
  );

  const showFullEstimate = step === 1 || step === 2 || step === 4;

  return (
    <div className="flex flex-col min-h-[calc(100vh-16px)] px-6 py-4">
      {/* Wizard Top Bar */}
      <div className="flex items-center justify-between gap-4 pb-3">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href="/campaign"
            className="rounded-md p-1 text-[#374151] hover:bg-[#f3f4f6]"
            title="Back to Campaign list"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>

          {editingName ? (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={nameDraft}
                maxLength={64}
                onChange={(e) => setNameDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    if (nameDraft.trim()) patch({ name: nameDraft.trim() });
                    setEditingName(false);
                  }
                }}
                className="rounded-md border border-[#5e6bfa] px-2 py-0.5 text-[14.5px] font-semibold text-[#111827] focus:outline-none"
                autoFocus
              />
              <button
                type="button"
                onClick={() => {
                  if (nameDraft.trim()) patch({ name: nameDraft.trim() });
                  setEditingName(false);
                }}
                className="rounded-md bg-[#5e6bfa] p-1 text-white"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <>
              <h1 className="text-[15px] font-semibold text-[#111827] truncate">
                {campaign.name}
              </h1>
              <button
                type="button"
                onClick={() => {
                  setNameDraft(campaign.name);
                  setEditingName(true);
                }}
                className="text-[#9ca3af] hover:text-[#374151] shrink-0"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          <span className="inline-flex items-center gap-1 text-[12px] text-[#6b7280] shrink-0 ml-1">
            <span className="h-1.5 w-1.5 rounded-full bg-[#9ca3af]" />
            Draft
          </span>

          <button
            type="button"
            onClick={() => {
              if (typeof navigator !== "undefined" && navigator.clipboard) {
                navigator.clipboard.writeText(campaign.code).catch(() => {});
              }
              showToast(`Copied ID ${campaign.code}`, "success");
            }}
            className="inline-flex items-center gap-1 text-[12px] text-[#9ca3af] hover:text-[#5e6bfa] shrink-0 ml-1"
          >
            <span>ID {campaign.code}</span>
            <Copy className="h-3 w-3" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleSaveDraft}
          className="rounded-lg border border-[#e5e7eb] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#374151] hover:bg-[#f9fafb] shrink-0"
        >
          Save draft
        </button>
      </div>

      {/* 5-Step Progress Stepper */}
      <div className="grid grid-cols-5 gap-3 mb-8">
        {STEPS.map((s) => {
          const isCompleted = step > s.num;
          const isActive = step === s.num;
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num)}
              className="text-left group focus:outline-none"
            >
              <div
                className={`h-[2px] w-full rounded-full mb-2 transition-colors ${
                  isActive || isCompleted ? "bg-[#1e293b]" : "bg-[#e5e7eb]"
                }`}
              />
              <div
                className={`flex items-center gap-1.5 text-[12px] ${
                  isActive
                    ? "font-semibold text-[#111827]"
                    : isCompleted
                    ? "font-normal text-[#6b7280] group-hover:text-[#111827]"
                    : "font-normal text-[#9ca3af] group-hover:text-[#4b5563]"
                }`}
              >
                {isCompleted ? (
                  <Check className="h-3 w-3 text-[#6b7280]" />
                ) : (
                  <span>{s.num}</span>
                )}
                <span className="truncate">{s.label}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Wizard Body */}
      <div className="mx-auto w-full max-w-[920px] grid grid-cols-1 lg:grid-cols-12 gap-10 pb-10">
        {/* Left Form Column */}
        <div className="lg:col-span-8">
          {/* STEP 1: CHANNEL */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-[20px] font-semibold text-[#111827]">Where will you send from?</h2>
                <p className="mt-1 text-[12.5px] text-[#9ca3af]">
                  Choose the channel type and sender for this campaign.
                </p>
              </div>

              {/* Channel Type custom dropdown */}
              <div className="relative">
                <label className="block text-[12.5px] font-medium text-[#111827] mb-1.5">
                  Channel type <span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setChannelTypeOpen((v) => !v)}
                  className="w-full flex items-center justify-between rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-[13px] text-[#111827] hover:border-[#d1d5db] focus:border-[#5e6bfa] focus:outline-none"
                >
                  <span className="inline-flex items-center gap-2">
                    <TelegramPlaneIcon className="h-4 w-4" />
                    <span>{campaign.channelType}</span>
                  </span>
                  <ChevronDown className="h-4 w-4 text-[#9ca3af]" />
                </button>

                {channelTypeOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 rounded-xl border border-[#e5e7eb] bg-white shadow-xl py-1.5 z-30 max-h-[300px] overflow-y-auto">
                    {CHANNEL_TYPES.map((ct) => (
                      <button
                        key={ct.id}
                        type="button"
                        disabled={!ct.available}
                        onClick={() => {
                          if (!ct.available) return;
                          patch({ channelType: ct.label });
                          setChannelTypeOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2 text-[13px] transition-colors ${
                          ct.available
                            ? "bg-[#eef0ff]/60 text-[#111827] font-medium hover:bg-[#eef0ff]"
                            : "text-[#9ca3af] cursor-not-allowed"
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          {ct.available ? (
                            <TelegramPlaneIcon className="h-4 w-4" />
                          ) : (
                            <span className="h-3.5 w-3.5 rounded-sm bg-[#e5e7eb] inline-block" />
                          )}
                          <span>{ct.label}</span>
                        </span>
                        {!ct.available && (
                          <span className="rounded bg-[#f3f4f6] px-1.5 py-0.5 text-[11px] text-[#6b7280]">
                            Coming soon
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Sending Channel */}
              <div>
                <label className="block text-[12.5px] font-medium text-[#111827] mb-1.5">
                  Sending channel <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    aria-label="Sending channel"
                    value={campaign.channelId ?? ""}
                    onChange={(e) => patch({ channelId: e.target.value || null })}
                    className="w-full rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-[13px] text-[#111827] focus:border-[#5e6bfa] focus:outline-none"
                  >
                    <option value="">Select a Telegram Bot channel...</option>
                    {state.channels
                      .filter((ch) => ch.channelType === "Telegram Bot")
                      .map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        {ch.name} ({ch.reachable} reachable)
                      </option>
                    ))}
                  </select>
                </div>

                {selectedChannel && (
                  <div className="mt-2 flex items-center gap-3 text-[11.5px] text-[#6b7280]">
                    <span className="inline-flex items-center gap-1 text-[#16a34a]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#16a34a]" />
                      {selectedChannel.health}
                    </span>
                    <span>Reachable {selectedChannel.reachable}</span>
                    <span>{selectedChannel.ratePerSec} msg/s</span>
                  </div>
                )}
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#5e6bfa] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4c58e8] transition-colors"
                >
                  <span>Next</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: AUDIENCE */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-[20px] font-semibold text-[#111827]">Who is this for?</h2>
                <p className="mt-1 text-[12.5px] text-[#9ca3af]">
                  Choose your audience, segments and control group.
                </p>
              </div>

              {/* Audience Radio */}
              <div>
                <div className="text-[12.5px] font-medium text-[#111827] mb-2.5">Audience</div>
                <div className="flex flex-wrap items-center gap-6 text-[13px]">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="audienceMode"
                      checked={campaign.audienceMode === "followers"}
                      onChange={() => patch({ audienceMode: "followers" })}
                      className="accent-[#5e6bfa] h-4 w-4"
                    />
                    <span className="text-[#111827]">Followers of the selected channel</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="audienceMode"
                      checked={campaign.audienceMode === "segments"}
                      onChange={() => patch({ audienceMode: "segments" })}
                      className="accent-[#5e6bfa] h-4 w-4"
                    />
                    <span className="text-[#111827]">Audience segments</span>
                  </label>
                </div>

                {campaign.audienceMode === "segments" && (
                  <div className="mt-3.5 rounded-xl bg-[#f5f6fa] p-4 space-y-4">
                    {/* Include segments */}
                    <div className="relative">
                      <label className="block text-[12.5px] font-medium text-[#111827] mb-1.5">
                        Include segments <span className="text-red-500">*</span>
                      </label>
                      <div
                        onClick={() => {
                          setIncludeSegOpen((v) => !v);
                          setExcludeSegOpen(false);
                        }}
                        className="min-h-[38px] w-full rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1.5 flex flex-wrap items-center gap-1.5 cursor-pointer"
                      >
                        {campaign.includeSegmentIds.length === 0 ? (
                          <span className="text-[12.5px] text-[#9ca3af] px-1">Select segments</span>
                        ) : (
                          campaign.includeSegmentIds.map((sid) => {
                            const seg = state.segments.find((s) => s.id === sid);
                            return (
                              <span
                                key={sid}
                                className="inline-flex items-center gap-1 rounded-md bg-[#eef0ff] px-2 py-0.5 text-[12px] font-medium text-[#4c58e8]"
                              >
                                <span className="max-w-[200px] truncate">{seg?.name ?? sid}</span>
                                <span className="text-[11px] opacity-75">({seg?.count ?? 0})</span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleSegment("includeSegmentIds", sid);
                                  }}
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </span>
                            );
                          })
                        )}
                      </div>

                      {includeSegOpen && (
                        <div className="absolute left-0 right-0 top-full mt-1 rounded-xl border border-[#e5e7eb] bg-white shadow-xl z-30 overflow-hidden">
                          <div className="p-2 border-b border-[#f3f4f6]">
                            <input
                              type="text"
                              value={segQuery}
                              onChange={(e) => setSegQuery(e.target.value)}
                              placeholder="Search segments..."
                              className="w-full rounded-md border border-[#e5e7eb] px-2.5 py-1 text-[12.5px] focus:border-[#5e6bfa] focus:outline-none"
                              autoFocus
                            />
                          </div>
                          <div className="max-h-[210px] overflow-y-auto py-1">
                            {filteredSegments.map((seg) => {
                              const picked = campaign.includeSegmentIds.includes(seg.id);
                              return (
                                <button
                                  key={seg.id}
                                  type="button"
                                  onClick={() => toggleSegment("includeSegmentIds", seg.id)}
                                  className={`w-full flex items-center justify-between px-3.5 py-2 text-[12.5px] text-left hover:bg-[#f3f4f6] ${
                                    picked ? "bg-[#eef0ff]/60 text-[#4c58e8] font-medium" : "text-[#374151]"
                                  }`}
                                >
                                  <span className="truncate pr-2">
                                    {seg.name} ({seg.count})
                                  </span>
                                  {picked && <Check className="h-3.5 w-3.5 shrink-0" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Exclude segments */}
                    <div className="relative">
                      <label className="block text-[12.5px] font-medium text-[#111827] mb-1.5">
                        Exclude segments <span className="text-[11.5px] font-normal text-[#9ca3af]">Optional</span>
                      </label>
                      <div
                        onClick={() => {
                          setExcludeSegOpen((v) => !v);
                          setIncludeSegOpen(false);
                        }}
                        className="min-h-[38px] w-full rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1.5 flex flex-wrap items-center gap-1.5 cursor-pointer"
                      >
                        {campaign.excludeSegmentIds.length === 0 ? (
                          <span className="text-[12.5px] text-[#9ca3af] px-1">Select segments</span>
                        ) : (
                          campaign.excludeSegmentIds.map((sid) => {
                            const seg = state.segments.find((s) => s.id === sid);
                            return (
                              <span
                                key={sid}
                                className="inline-flex items-center gap-1 rounded-md bg-[#fee2e2] px-2 py-0.5 text-[12px] font-medium text-[#b91c1c]"
                              >
                                <span className="max-w-[200px] truncate">{seg?.name ?? sid}</span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleSegment("excludeSegmentIds", sid);
                                  }}
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </span>
                            );
                          })
                        )}
                      </div>

                      {excludeSegOpen && (
                        <div className="absolute left-0 right-0 top-full mt-1 rounded-xl border border-[#e5e7eb] bg-white shadow-xl z-30 max-h-[200px] overflow-y-auto py-1">
                          {state.segments.map((seg) => {
                            const picked = campaign.excludeSegmentIds.includes(seg.id);
                            return (
                              <button
                                key={seg.id}
                                type="button"
                                onClick={() => toggleSegment("excludeSegmentIds", seg.id)}
                                className={`w-full flex items-center justify-between px-3.5 py-2 text-[12.5px] text-left hover:bg-[#f3f4f6] ${
                                  picked ? "bg-[#fef2f2] text-[#b91c1c] font-medium" : "text-[#374151]"
                                }`}
                              >
                                <span className="truncate pr-2">
                                  {seg.name} ({seg.count})
                                </span>
                                {picked && <Check className="h-3.5 w-3.5 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Holdout */}
              <div className="pt-1">
                <div className="text-[12.5px] font-medium text-[#111827] mb-2">Holdout</div>
                <label className="inline-flex items-center gap-2.5 cursor-pointer">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={campaign.holdoutEnabled}
                    onClick={() => patch({ holdoutEnabled: !campaign.holdoutEnabled })}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      campaign.holdoutEnabled ? "bg-[#5e6bfa]" : "bg-[#d1d5db]"
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        campaign.holdoutEnabled ? "translate-x-4.5" : "translate-x-1"
                      }`}
                    />
                  </button>
                  <span className="text-[13px] font-medium text-[#111827]">Reserve a holdout group</span>
                </label>
                <p className="mt-1.5 text-[11.5px] leading-[1.45] text-[#9ca3af] pl-11">
                  Each user is randomly assigned to the holdout at this rate and stays in the same group every time; it isn&apos;t an exact head count, so small audiences can deviate from the percentage.
                </p>

                {campaign.holdoutEnabled && (
                  <div className="mt-3 rounded-xl bg-[#f5f6fa] px-4 py-3 flex items-center gap-3">
                    <span className="text-[12.5px] text-[#374151]">Holdout percentage</span>
                    <div className="inline-flex items-center rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1">
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={campaign.holdoutPercent}
                        onChange={(e) =>
                          patch({
                            holdoutPercent: Math.max(1, Math.min(50, Number(e.target.value) || 0)),
                          })
                        }
                        className="w-10 text-[13px] text-[#111827] focus:outline-none tabular-nums"
                      />
                      <span className="text-[12px] text-[#9ca3af]">%</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#5e6bfa] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4c58e8] transition-colors"
                >
                  <span>Next</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-[13px] text-[#4b5563] hover:text-[#111827]"
                >
                  Previous
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: CONTENT */}
          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-[20px] font-semibold text-[#111827]">What will you send?</h2>
                <p className="mt-1 text-[12.5px] text-[#9ca3af]">
                  Edit your message, media and links, then preview it.
                </p>
              </div>

              {/* Message HTML editor */}
              <div>
                <div className="flex items-center gap-1 text-[12.5px] font-medium text-[#111827] mb-1.5">
                  <span>Message text (HTML)</span>
                  <span className="text-red-500">*</span>
                  <Info className="h-3.5 w-3.5 text-[#9ca3af]" />
                </div>

                <div className="rounded-xl border border-[#e5e7eb] bg-white overflow-visible focus-within:border-[#5e6bfa] focus-within:ring-2 focus-within:ring-[#5e6bfa]/15">
                  {/* Toolbar */}
                  <div className="flex flex-wrap items-center gap-1 px-2.5 py-2 border-b border-[#f0f1f5] bg-[#fafafa] rounded-t-xl relative">
                    {[
                      { icon: Bold, label: "Bold", open: "<b>", close: "</b>" },
                      { icon: Italic, label: "Italic", open: "<i>", close: "</i>" },
                      { icon: Underline, label: "Underline", open: "<u>", close: "</u>" },
                      { icon: Strikethrough, label: "Strikethrough", open: "<s>", close: "</s>" },
                      { icon: Code, label: "Code", open: "<code>", close: "</code>" },
                      { icon: Link2, label: "Link", open: '<a href="https://engagelab.com">', close: "</a>" },
                    ].map(({ icon: Icon, label, open, close }) => (
                      <button
                        key={label}
                        type="button"
                        title={label}
                        onClick={() => applyFormat(open, close)}
                        className="rounded p-1.5 text-[#4b5563] hover:bg-[#e5e7eb]/70 hover:text-[#111827]"
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </button>
                    ))}

                    <div className="h-4 w-px bg-[#e5e7eb] mx-1" />

                    {/* Insert Variable Picker */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setVarPickerOpen((v) => !v)}
                        className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] font-medium text-[#374151] hover:bg-[#e5e7eb]/70"
                      >
                        <span className="font-mono text-[#6b7280]">{"{ }"}</span>
                        <span>Insert variable</span>
                        <span className="rounded border border-[#d1d5db] px-1 text-[10px] text-[#6b7280]">/</span>
                      </button>

                      {varPickerOpen && (
                        <div className="absolute left-0 top-full mt-1.5 w-[240px] rounded-xl border border-[#e5e7eb] bg-white shadow-xl z-40 overflow-hidden">
                          <div className="p-2 border-b border-[#f3f4f6]">
                            <div className="relative">
                              <Search className="h-3.5 w-3.5 text-[#9ca3af] absolute left-2.5 top-1/2 -translate-y-1/2" />
                              <input
                                type="text"
                                value={varQuery}
                                onChange={(e) => setVarQuery(e.target.value)}
                                placeholder="Please enter attribute search"
                                className="w-full rounded-lg border border-[#5e6bfa] pl-8 pr-2.5 py-1.5 text-[12px] focus:outline-none"
                                autoFocus
                              />
                            </div>
                          </div>
                          <div className="max-h-[210px] overflow-y-auto py-1">
                            {["Telegram profile", "User attributes"].map((grp) => {
                              const items = filteredVars.filter((v) => v.group === grp);
                              if (items.length === 0) return null;
                              return (
                                <div key={grp}>
                                  <div className="px-3 py-1 text-[11px] font-medium text-[#9ca3af]">
                                    {grp}
                                  </div>
                                  {items.map((v) => (
                                    <button
                                      key={v.key}
                                      type="button"
                                      onClick={() => insertVariable(v.key)}
                                      className="w-full text-left px-3 py-1.5 text-[12.5px] text-[#1f2937] hover:bg-[#eef0ff] hover:text-[#4c58e8]"
                                    >
                                      {v.label}
                                    </button>
                                  ))}
                                </div>
                              );
                            })}
                          </div>
                          <div className="px-3 py-1.5 border-t border-[#f3f4f6] text-[11px] text-[#9ca3af]">
                            Type / in the message to insert a variable
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Textarea */}
                  <div className="relative p-3">
                    <textarea
                      ref={textareaRef}
                      rows={5}
                      maxLength={4096}
                      value={campaign.messageHtml}
                      onChange={(e) => patch({ messageHtml: e.target.value })}
                      placeholder="Write your Telegram message here... Use {{telegram_username}} for personalization."
                      className="w-full resize-none border-0 bg-transparent text-[13px] leading-[1.55] text-[#111827] placeholder:text-[#9ca3af] focus:outline-none"
                    />
                    <div className="text-right text-[11px] text-[#9ca3af] tabular-nums">
                      {campaign.messageHtml.length} / 4,096
                    </div>
                  </div>
                </div>
              </div>

              {/* Media Optional */}
              <div>
                <div className="flex items-center gap-1 text-[12.5px] font-medium text-[#111827] mb-1.5">
                  <span>Media</span>
                  <span className="text-[11.5px] font-normal text-[#9ca3af]">Optional</span>
                  <Info className="h-3.5 w-3.5 text-[#9ca3af]" />
                </div>
                {showMediaInput ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="url"
                      value={campaign.mediaUrl}
                      onChange={(e) => patch({ mediaUrl: e.target.value })}
                      placeholder="https://example.com/promo-banner.jpg"
                      className="flex-1 rounded-lg border border-[#e5e7eb] px-3 py-1.5 text-[12.5px] focus:border-[#5e6bfa] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        patch({ mediaUrl: "" });
                        setShowMediaInput(false);
                      }}
                      className="rounded-lg p-1.5 text-[#9ca3af] hover:bg-[#f3f4f6] hover:text-red-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowMediaInput(true)}
                    className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#5e6bfa] hover:text-[#4c58e8]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add media
                  </button>
                )}
              </div>

              {/* Link buttons Optional */}
              <div>
                <div className="flex items-center gap-1 text-[12.5px] font-medium text-[#111827] mb-2">
                  <span>Link buttons</span>
                  <span className="text-[11.5px] font-normal text-[#9ca3af]">Optional</span>
                  <Info className="h-3.5 w-3.5 text-[#9ca3af]" />
                </div>

                <div className="space-y-2 mb-2">
                  {campaign.linkButtons.map((btn, idx) => (
                    <div key={btn.id} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={btn.label}
                        onChange={(e) => {
                          const next = [...campaign.linkButtons];
                          next[idx] = { ...btn, label: e.target.value };
                          patch({ linkButtons: next });
                        }}
                        placeholder="Button label"
                        className="w-[34%] rounded-lg border border-[#e5e7eb] px-3 py-1.5 text-[12.5px] focus:border-[#5e6bfa] focus:outline-none"
                      />
                      <input
                        type="url"
                        value={btn.url}
                        onChange={(e) => {
                          const next = [...campaign.linkButtons];
                          next[idx] = { ...btn, url: e.target.value };
                          patch({ linkButtons: next });
                        }}
                        placeholder="https://t.me/..."
                        className="flex-1 rounded-lg border border-[#e5e7eb] px-3 py-1.5 text-[12.5px] focus:border-[#5e6bfa] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          patch({
                            linkButtons: campaign.linkButtons.filter((b) => b.id !== btn.id),
                          })
                        }
                        className="rounded-lg p-1.5 text-[#9ca3af] hover:bg-[#f3f4f6] hover:text-red-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    patch({
                      linkButtons: [
                        ...campaign.linkButtons,
                        { id: `btn-${Date.now()}`, label: "", url: "" },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#5e6bfa] hover:text-[#4c58e8]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add button
                </button>
              </div>

              {/* Send options */}
              <div>
                <div className="text-[12.5px] font-medium text-[#111827] mb-2">Send options</div>
                <div className="flex flex-wrap items-center gap-5 text-[12.5px] text-[#374151] mb-3">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={campaign.showLinkPreview}
                      onChange={(e) => patch({ showLinkPreview: e.target.checked })}
                      className="accent-[#5e6bfa] rounded"
                    />
                    <span>Show link preview</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={campaign.sendSilently}
                      onChange={(e) => patch({ sendSilently: e.target.checked })}
                      className="accent-[#5e6bfa] rounded"
                    />
                    <span>Send silently</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={campaign.protectContent}
                      onChange={(e) => patch({ protectContent: e.target.checked })}
                      className="accent-[#5e6bfa] rounded"
                    />
                    <span>Protect content</span>
                  </label>
                </div>

                <div className="rounded-xl bg-[#f5f6fa] px-4 py-3">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={campaign.addUtmParameters}
                      onClick={() => patch({ addUtmParameters: !campaign.addUtmParameters })}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                        campaign.addUtmParameters ? "bg-[#5e6bfa]" : "bg-[#d1d5db]"
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                          campaign.addUtmParameters ? "translate-x-4.5" : "translate-x-1"
                        }`}
                      />
                    </button>
                    <span className="text-[12.5px] font-medium text-[#111827]">Add UTM parameters</span>
                  </label>
                  {campaign.addUtmParameters && (
                    <div className="mt-1 pl-11 text-[11.5px] text-[#9ca3af] font-mono">
                      utm_source=telegram · utm_medium=campaign · utm_campaign={campaign.id}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#5e6bfa] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4c58e8] transition-colors"
                >
                  <span>Next</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-[13px] text-[#4b5563] hover:text-[#111827]"
                >
                  Previous
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: SCHEDULE & CONVERSION */}
          {step === 4 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-[20px] font-semibold text-[#111827]">When will you send?</h2>
                <p className="mt-1 text-[12.5px] text-[#9ca3af]">
                  Set the delivery time and policy, then choose a conversion goal.
                </p>
              </div>

              {/* Send at radios */}
              <div>
                <div className="flex items-center gap-1 text-[12.5px] font-medium text-[#111827] mb-2">
                  <span>Send at</span>
                  <Info className="h-3.5 w-3.5 text-[#9ca3af]" />
                </div>
                <div className="flex items-center gap-6 text-[13px]">
                  {(
                    [
                      { value: "send_now", label: "Send now" },
                      { value: "scheduled", label: "Scheduled" },
                      { value: "recurring", label: "Recurring" },
                    ] as { value: ScheduleMode; label: string }[]
                  ).map((opt) => (
                    <label key={opt.value} className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="scheduleMode"
                        checked={campaign.scheduleMode === opt.value}
                        onChange={() => patch({ scheduleMode: opt.value })}
                        className="accent-[#5e6bfa] h-4 w-4"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>

                {/* Scheduled box */}
                {campaign.scheduleMode === "scheduled" && (
                  <div className="mt-3 rounded-xl bg-[#f5f6fa] p-4 space-y-3.5">
                    <div>
                      <label className="block text-[12px] font-medium text-[#111827] mb-1.5">
                        Send at <span className="text-red-500">*</span>
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="date"
                          value={campaign.scheduledDate}
                          onChange={(e) => patch({ scheduledDate: e.target.value })}
                          className="rounded-lg border border-[#e5e7eb] bg-white px-3 py-1.5 text-[12.5px] focus:border-[#5e6bfa] focus:outline-none"
                        />
                        <input
                          type="time"
                          value={campaign.scheduledTime}
                          onChange={(e) => patch({ scheduledTime: e.target.value })}
                          className="rounded-lg border border-[#e5e7eb] bg-white px-3 py-1.5 text-[12.5px] focus:border-[#5e6bfa] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="text-[12px] font-medium text-[#111827] mb-1.5">Timezone</div>
                      <div className="flex flex-wrap items-center gap-5 text-[12.5px]">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="tzMode"
                            checked={campaign.timezoneMode === "org"}
                            onChange={() => patch({ timezoneMode: "org" })}
                            className="accent-[#5e6bfa]"
                          />
                          <span>
                            Organization timezone{" "}
                            <span className="text-[#9ca3af]">{state.orgTimezone}</span>
                          </span>
                        </label>
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="tzMode"
                            checked={campaign.timezoneMode === "user"}
                            onChange={() => patch({ timezoneMode: "user" })}
                            className="accent-[#5e6bfa]"
                          />
                          <span>User timezone</span>
                        </label>
                      </div>
                    </div>

                    <p className="text-[11.5px] text-[#9ca3af]">
                      Editing locks 15 minutes before delivery. Segments, channel and balance are checked again before sending.
                    </p>
                  </div>
                )}

                {/* Recurring box */}
                {campaign.scheduleMode === "recurring" && (
                  <div className="mt-3 rounded-xl bg-[#f5f6fa] p-4 space-y-3.5">
                    <div>
                      <div className="text-[12px] font-medium text-[#111827] mb-1.5">Timezone</div>
                      <div className="flex flex-wrap items-center gap-5 text-[12.5px]">
                        <label className="inline-flex items-center gap-2">
                          <input type="radio" checked readOnly className="accent-[#5e6bfa]" />
                          <span>
                            Organization timezone{" "}
                            <span className="text-[#9ca3af]">{state.orgTimezone}</span>
                          </span>
                        </label>
                        <label className="inline-flex items-center gap-2 opacity-45 cursor-not-allowed">
                          <input type="radio" disabled />
                          <span>User timezone</span>
                        </label>
                      </div>
                      <p className="mt-1 text-[11.5px] text-[#9ca3af]">
                        Recurring campaigns use the organization time zone; user time zones aren&apos;t supported yet.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[12px] font-medium text-[#111827] mb-1">
                          Frequency <span className="text-red-500">*</span>
                        </label>
                        <div className="flex items-center gap-1.5">
                          <select
                            value={campaign.recurringFrequency}
                            onChange={(e) =>
                              patch({ recurringFrequency: e.target.value as RecurringFrequency })
                            }
                            className="rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[12.5px] focus:border-[#5e6bfa] focus:outline-none"
                          >
                            <option value="Daily">Daily</option>
                            <option value="Weekly">Weekly</option>
                            <option value="Monthly">Monthly</option>
                          </select>
                          <input
                            type="time"
                            value={campaign.scheduledTime}
                            onChange={(e) => patch({ scheduledTime: e.target.value })}
                            className="rounded-lg border border-[#e5e7eb] bg-white px-2 py-1.5 text-[12.5px] focus:border-[#5e6bfa] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[12px] font-medium text-[#111827] mb-1">
                          Start date <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="date"
                          value={campaign.scheduledDate}
                          onChange={(e) => patch({ scheduledDate: e.target.value })}
                          className="w-full rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[12.5px] focus:border-[#5e6bfa] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[12px] font-medium text-[#111827] mb-1">
                          End condition
                        </label>
                        <select
                          value={campaign.recurringEndCondition}
                          onChange={(e) =>
                            patch({
                              recurringEndCondition: e.target.value as Campaign["recurringEndCondition"],
                            })
                          }
                          className="w-full rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[12.5px] focus:border-[#5e6bfa] focus:outline-none"
                        >
                          <option value="Never">Never</option>
                          <option value="On date">On date</option>
                          <option value="After N runs">After N runs</option>
                        </select>
                      </div>
                    </div>

                    {/* Weekday pills */}
                    {campaign.recurringFrequency === "Weekly" && (
                      <div className="flex items-center gap-1.5">
                        {WEEKDAYS.map((day) => {
                          const active = campaign.recurringWeekdays.includes(day);
                          return (
                            <button
                              key={day}
                              type="button"
                              onClick={() => {
                                const next = active
                                  ? campaign.recurringWeekdays.filter((d) => d !== day)
                                  : [...campaign.recurringWeekdays, day];
                                patch({ recurringWeekdays: next.length ? next : [day] });
                              }}
                              className={`h-8 w-8 rounded-lg border text-[12px] font-medium transition-colors ${
                                active
                                  ? "border-[#5e6bfa] bg-[#eef0ff] text-[#5e6bfa]"
                                  : "border-[#e5e7eb] bg-white text-[#4b5563] hover:bg-[#f9fafb]"
                              }`}
                            >
                              {day}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <p className="text-[11.5px] text-[#9ca3af]">
                      Each batch has its own report. Batches missed while paused are skipped.
                    </p>
                  </div>
                )}
              </div>

              {/* Delivery policy */}
              <div>
                <div className="text-[12.5px] font-medium text-[#111827] mb-2">Delivery policy</div>
                <label className="inline-flex items-center gap-2.5 cursor-pointer">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={campaign.paidBroadcast}
                    onClick={() => patch({ paidBroadcast: !campaign.paidBroadcast })}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      campaign.paidBroadcast ? "bg-[#5e6bfa]" : "bg-[#d1d5db]"
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        campaign.paidBroadcast ? "translate-x-4.5" : "translate-x-1"
                      }`}
                    />
                  </button>
                  <span className="text-[13px] font-medium text-[#111827]">
                    Enable paid broadcast when eligible
                  </span>
                </label>
                <p className="mt-1 pl-11 text-[11.5px] text-[#9ca3af]">
                  The free rate applies when the channel does not meet all conditions.
                </p>
              </div>

              {/* Conversion goal */}
              <div>
                <div className="text-[12.5px] font-medium text-[#111827] mb-2">Conversion goal</div>
                <label className="inline-flex items-center gap-2.5 cursor-pointer">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={campaign.trackConversions}
                    onClick={() => patch({ trackConversions: !campaign.trackConversions })}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      campaign.trackConversions ? "bg-[#5e6bfa]" : "bg-[#d1d5db]"
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        campaign.trackConversions ? "translate-x-4.5" : "translate-x-1"
                      }`}
                    />
                  </button>
                  <span className="text-[13px] font-medium text-[#111827]">Track conversions</span>
                </label>

                {!campaign.trackConversions ? (
                  <p className="mt-1 pl-11 text-[11.5px] text-[#9ca3af]">No conversion goal</p>
                ) : (
                  <div className="mt-3 rounded-xl bg-[#f5f6fa] p-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-7">
                        <label className="block text-[12px] font-medium text-[#111827] mb-1">
                          Target event <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={campaign.conversionEvent}
                          onChange={(e) => patch({ conversionEvent: e.target.value })}
                          className="w-full rounded-lg border border-[#e5e7eb] bg-white px-3 py-1.5 text-[12.5px] focus:border-[#5e6bfa] focus:outline-none"
                        >
                          <option value="">Please select an event</option>
                          {CONVERSION_EVENTS.map((ev) => (
                            <option key={ev} value={ev}>
                              {ev}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-5">
                        <label className="block text-[12px] font-medium text-[#111827] mb-1">
                          Attribution window
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={1}
                            max={30}
                            value={campaign.attributionWindowDays}
                            onChange={(e) =>
                              patch({ attributionWindowDays: Math.max(1, Number(e.target.value) || 1) })
                            }
                            className="w-16 rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[12.5px] focus:border-[#5e6bfa] focus:outline-none"
                          />
                          <span className="rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[12.5px] text-[#4b5563]">
                            Days
                          </span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[12px] font-medium text-[#111827] mb-1">
                        Revenue attribute <span className="text-[11px] font-normal text-[#9ca3af]">Optional</span>
                      </label>
                      <select
                        disabled={!campaign.conversionEvent}
                        value={campaign.revenueAttribute}
                        onChange={(e) => patch({ revenueAttribute: e.target.value })}
                        className="w-full rounded-lg border border-[#e5e7eb] bg-white px-3 py-1.5 text-[12.5px] disabled:bg-[#f3f4f6] disabled:text-[#9ca3af]"
                      >
                        <option value="">
                          {campaign.conversionEvent ? "Select revenue attribute" : "Choose a goal event first"}
                        </option>
                        {REVENUE_ATTRIBUTES.map((attr) => (
                          <option key={attr} value={attr}>
                            {attr}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(5)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#5e6bfa] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4c58e8] transition-colors"
                >
                  <span>Next</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="text-[13px] text-[#4b5563] hover:text-[#111827]"
                >
                  Previous
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: REVIEW */}
          {step === 5 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-[20px] font-semibold text-[#111827]">
                  Send to {estimate.estimatedRecipients} {estimate.estimatedRecipients === 1 ? "person" : "people"}{" "}
                  {campaign.scheduleMode === "send_now"
                    ? "immediately"
                    : `at ${campaign.scheduledDate} ${campaign.scheduledTime}`}
                </h2>
                <p className="mt-1 text-[12px] text-[#9ca3af]">
                  {campaign.scheduleMode === "send_now"
                    ? "Send now"
                    : campaign.scheduleMode === "recurring"
                    ? `Recurring (${campaign.recurringFrequency})`
                    : "Scheduled"}{" "}
                  · Antarctica/Casey · Estimated duration {estimate.estimatedDurationSec}s
                </p>
              </div>

              {/* Summary rows with Edit links */}
              <div className="divide-y divide-[#f0f1f5] border-y border-[#f0f1f5] text-[13px]">
                <div className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-6">
                    <span className="w-28 text-[#9ca3af] shrink-0">Channel</span>
                    <span className="font-medium text-[#111827]">
                      {selectedChannel?.name ?? "Not selected"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-[12px] text-[#5e6bfa] hover:underline"
                  >
                    Edit
                  </button>
                </div>

                <div className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-6">
                    <span className="w-28 text-[#9ca3af] shrink-0">Audience</span>
                    <span className="font-medium text-[#111827]">
                      {campaign.audienceMode === "followers"
                        ? "Channel followers"
                        : campaign.includeSegmentIds
                            .map((sid) => state.segments.find((s) => s.id === sid)?.name)
                            .filter(Boolean)
                            .join(", ") || "No segments"}
                      {campaign.holdoutEnabled ? ` · Holdout ${campaign.holdoutPercent}%` : ""}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="text-[12px] text-[#5e6bfa] hover:underline"
                  >
                    Edit
                  </button>
                </div>

                <div className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-6">
                    <span className="w-28 text-[#9ca3af] shrink-0">Content</span>
                    <span className="font-medium text-[#111827]">
                      {campaign.messageHtml.length} characters · {campaign.mediaUrl ? 1 : 0} media ·{" "}
                      {campaign.linkButtons.length} link {campaign.linkButtons.length === 1 ? "button" : "buttons"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="text-[12px] text-[#5e6bfa] hover:underline"
                  >
                    Edit
                  </button>
                </div>

                <div className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-6">
                    <span className="w-28 text-[#9ca3af] shrink-0">Schedule &amp; conversion</span>
                    <span className="font-medium text-[#111827]">
                      {campaign.scheduleMode === "send_now"
                        ? "Send now"
                        : `Scheduled · ${campaign.scheduledDate.slice(5)} ${campaign.scheduledTime}`}{" "}
                      · {campaign.trackConversions ? `Goal: ${campaign.conversionEvent || "Unset"}` : "No conversion goal"}
                      {isScheduledInPast && (
                        <span className="text-[#ef4444] ml-1.5">· Scheduled time is in the past</span>
                      )}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="text-[12px] text-[#5e6bfa] hover:underline"
                  >
                    Edit
                  </button>
                </div>
              </div>

              {/* Pre-send checks (Preflight) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13px] font-semibold text-[#111827]">Pre-send checks</h3>
                  <button
                    type="button"
                    onClick={handleRunPreflight}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-[#5e6bfa] hover:text-[#4c58e8]"
                  >
                    <RefreshCw className={`h-3 w-3 ${preflightRunning ? "animate-spin" : ""}`} />
                    Check again
                  </button>
                </div>

                {/* Issues */}
                {preflightIssues.map((issue) => (
                  <div
                    key={issue.id}
                    className="flex items-center justify-between text-[12.5px] text-[#ef4444]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{issue.message}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(issue.fixStep)}
                      className="text-[#5e6bfa] font-medium hover:underline"
                    >
                      Fix
                    </button>
                  </div>
                ))}

                {/* Passed collapsible */}
                <button
                  type="button"
                  onClick={() => setPassedExpanded((v) => !v)}
                  className="w-full flex items-center justify-between text-[12.5px] text-[#374151] py-0.5"
                >
                  <span className="inline-flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#16a34a]" />
                    <span>{preflightPassed.length} check{preflightPassed.length === 1 ? "" : "s"} passed</span>
                  </span>
                  <ChevronRight
                    className={`h-3.5 w-3.5 text-[#9ca3af] transition-transform ${
                      passedExpanded ? "rotate-90" : ""
                    }`}
                  />
                </button>
                {passedExpanded && (
                  <ul className="pl-6 space-y-1 text-[12px] text-[#6b7280]">
                    {preflightPassed.map((p) => (
                      <li key={p}>• {p}</li>
                    ))}
                  </ul>
                )}

                {/* Test message info */}
                <div className="flex items-center justify-between text-[12.5px] text-[#6b7280]">
                  <span className="inline-flex items-center gap-2">
                    {campaign.testSentAt ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-[#16a34a]" />
                        <span className="text-[#111827]">Test message sent at {campaign.testSentAt}</span>
                      </>
                    ) : (
                      <>
                        <Info className="h-4 w-4 text-[#9ca3af]" />
                        <span>No test message has been sent</span>
                      </>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSendTestOpen(true)}
                    className="text-[12px] text-[#5e6bfa] hover:underline"
                  >
                    Send test
                  </button>
                </div>
              </div>

              {/* Confirmation checkbox + Submit */}
              <div className="space-y-3 pt-2">
                <label className="inline-flex items-center gap-2 text-[12.5px] text-[#374151] cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={preflightIssues.length > 0}
                    checked={confirmed}
                    onChange={(e) => setConfirmed(e.target.checked)}
                    className="accent-[#5e6bfa] h-4 w-4 rounded disabled:opacity-40"
                  />
                  <span className={preflightIssues.length > 0 ? "text-[#9ca3af]" : ""}>
                    I have reviewed the configuration and confirm{" "}
                    {campaign.scheduleMode === "send_now" ? "immediate delivery" : "scheduled delivery"}
                  </span>
                </label>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    disabled={!canConfirm}
                    onClick={handleConfirmDelivery}
                    className="rounded-lg bg-[#5e6bfa] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4c58e8] disabled:bg-[#c7cdfd] disabled:cursor-not-allowed transition-colors"
                  >
                    {campaign.scheduleMode === "send_now"
                      ? "Send now"
                      : "Confirm scheduled delivery"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="text-[13px] text-[#4b5563] hover:text-[#111827]"
                  >
                    Previous
                  </button>
                  {preflightIssues.length > 0 && (
                    <span className="text-[12px] text-[#ef4444]">
                      {preflightIssues.length} item(s) must be fixed, then check again
                    </span>
                  )}
                </div>

                <p className="text-[11.5px] text-[#9ca3af]">
                  Delivery starts at the scheduled time. Sent messages cannot be recalled.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Right Persistent Column */}
        <div className="lg:col-span-4 space-y-6">
          {/* Full Audience Estimate on Steps 1, 2, 4 */}
          {showFullEstimate && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[13.5px] font-semibold text-[#111827]">Audience estimate</h3>
                <button
                  type="button"
                  onClick={handleRecalculate}
                  className="inline-flex items-center gap-1 text-[11.5px] text-[#5e6bfa] hover:underline"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>{lastCalculated}</span>
                </button>
              </div>

              <div>
                <div className="text-[11.5px] text-[#9ca3af]">Estimated recipients</div>
                <div className="text-[22px] font-bold text-[#111827] tabular-nums leading-tight mt-0.5">
                  {estimate.estimatedRecipients.toLocaleString()}
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-[#e5e7eb] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#22c55e] transition-all"
                    style={{ width: estimate.estimatedRecipients > 0 ? "100%" : "0%" }}
                  />
                </div>
              </div>

              <dl className="space-y-1.5 text-[12px] pt-1">
                <div className="flex justify-between font-medium text-[#111827]">
                  <dt>Audience members</dt>
                  <dd className="tabular-nums">{estimate.audienceMembers}</dd>
                </div>
                {step >= 2 && (
                  <>
                    <div className="flex justify-between text-[#9ca3af]">
                      <dt>Excluded by segments</dt>
                      <dd className="tabular-nums">{estimate.excludedBySegments}</dd>
                    </div>
                    <div className="flex justify-between font-medium text-[#111827]">
                      <dt>Target users</dt>
                      <dd className="tabular-nums">{estimate.targetUsers}</dd>
                    </div>
                  </>
                )}
                <div className="flex justify-between text-[#9ca3af]">
                  <dt>No Telegram identity</dt>
                  <dd className="tabular-nums">{estimate.noTelegramIdentity}</dd>
                </div>
                <div className="flex justify-between text-[#9ca3af]">
                  <dt>Not following the channel</dt>
                  <dd className="tabular-nums">{estimate.notFollowing}</dd>
                </div>
                <div className="flex justify-between text-[#9ca3af]">
                  <dt>Blocked the channel</dt>
                  <dd className="tabular-nums">{estimate.blocked}</dd>
                </div>
                <div className="flex justify-between text-[#9ca3af]">
                  <dt>Unsubscribed</dt>
                  <dd className="tabular-nums">{estimate.unsubscribed}</dd>
                </div>
                <div className="flex justify-between font-medium text-[#111827]">
                  <dt>Eligible users</dt>
                  <dd className="tabular-nums">{estimate.eligibleUsers}</dd>
                </div>
                <div className="flex justify-between text-[#9ca3af]">
                  <dt>Holdout</dt>
                  <dd className="tabular-nums">
                    {step === 1
                      ? "Set in step 2"
                      : campaign.holdoutEnabled
                      ? `-${estimate.holdoutUsers} (${campaign.holdoutPercent}%)`
                      : 0}
                  </dd>
                </div>
                {step === 4 && (
                  <>
                    <div className="flex justify-between font-medium text-[#111827]">
                      <dt>Planned recipients</dt>
                      <dd className="tabular-nums">{estimate.plannedRecipients}</dd>
                    </div>
                    <div className="flex justify-between font-medium text-[#111827]">
                      <dt>Estimated recipients</dt>
                      <dd className="tabular-nums">{estimate.estimatedRecipients}</dd>
                    </div>
                  </>
                )}
              </dl>

              <dl className="space-y-1.5 text-[12px] pt-3 border-t border-[#f0f1f5]">
                {step === 4 && campaign.scheduleMode !== "send_now" && (
                  <div className="flex justify-between text-[#4b5563]">
                    <dt>{campaign.scheduleMode === "recurring" ? "Start date" : "Send at"}</dt>
                    <dd className="tabular-nums font-medium text-[#111827]">
                      {campaign.scheduledDate} {campaign.scheduledTime}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between text-[#4b5563]">
                  <dt>Rate</dt>
                  <dd className="tabular-nums">{estimate.ratePerSec} msg/s</dd>
                </div>
                <div className="flex justify-between text-[#4b5563]">
                  <dt>Estimated duration</dt>
                  <dd className="tabular-nums">{estimate.estimatedDurationSec}s</dd>
                </div>
                <div className="flex justify-between text-[#4b5563]">
                  <dt>Estimated cost</dt>
                  <dd className="tabular-nums">{estimate.estimatedCost}</dd>
                </div>
              </dl>

              <p className="text-[11px] text-[#9ca3af] pt-1">
                Exact estimate · Final audience is locked at delivery
              </p>
            </div>
          )}

          {/* Compact Audience Estimate + Breakdown Popover + Live Preview on Step 3 */}
          {step === 3 && (
            <>
              <div className="relative space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13.5px] font-semibold text-[#111827]">Audience estimate</h3>
                  <button
                    type="button"
                    onClick={handleRecalculate}
                    className="inline-flex items-center gap-1 text-[11px] text-[#9ca3af] hover:text-[#5e6bfa]"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Calculated at {lastCalculated}</span>
                  </button>
                </div>

                <div>
                  <div className="text-[11.5px] text-[#9ca3af]">Estimated recipients</div>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="text-[20px] font-bold text-[#111827] tabular-nums">
                      {estimate.estimatedRecipients}
                    </span>
                    <span className="text-[12px] text-[#6b7280]">users</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-[#e5e7eb] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#22c55e]"
                      style={{ width: estimate.estimatedRecipients > 0 ? "100%" : "0%" }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="text-[#9ca3af]">Final audience is locked at delivery</span>
                  <button
                    type="button"
                    onClick={() => setBreakdownOpen((v) => !v)}
                    className="inline-flex items-center gap-0.5 font-medium text-[#5e6bfa] hover:underline shrink-0"
                  >
                    <span>View breakdown</span>
                    <ChevronDown className="h-3 w-3" />
                  </button>
                </div>

                {breakdownOpen && (
                  <div className="absolute right-0 top-full mt-2 w-[265px] rounded-xl border border-[#e5e7eb] bg-white p-4 shadow-xl z-40">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[13px] font-semibold text-[#111827]">Estimate breakdown</span>
                      <button
                        type="button"
                        onClick={() => setBreakdownOpen(false)}
                        className="text-[#9ca3af] hover:text-[#111827]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <dl className="space-y-1.5 text-[12px]">
                      <div className="flex justify-between font-medium text-[#111827]">
                        <dt>Audience members</dt>
                        <dd className="tabular-nums">{estimate.audienceMembers}</dd>
                      </div>
                      <div className="flex justify-between text-[#9ca3af]">
                        <dt>Excluded by segments</dt>
                        <dd className="tabular-nums">{estimate.excludedBySegments}</dd>
                      </div>
                      <div className="flex justify-between font-medium text-[#111827]">
                        <dt>Target users</dt>
                        <dd className="tabular-nums">{estimate.targetUsers}</dd>
                      </div>
                      <div className="flex justify-between text-[#9ca3af]">
                        <dt>No Telegram identity</dt>
                        <dd className="tabular-nums">{estimate.noTelegramIdentity}</dd>
                      </div>
                      <div className="flex justify-between text-[#9ca3af]">
                        <dt>Not following the channel</dt>
                        <dd className="tabular-nums">{estimate.notFollowing}</dd>
                      </div>
                      <div className="flex justify-between text-[#9ca3af]">
                        <dt>Blocked the channel</dt>
                        <dd className="tabular-nums">{estimate.blocked}</dd>
                      </div>
                      <div className="flex justify-between text-[#9ca3af]">
                        <dt>Unsubscribed</dt>
                        <dd className="tabular-nums">{estimate.unsubscribed}</dd>
                      </div>
                      <div className="flex justify-between font-medium text-[#111827]">
                        <dt>Eligible users</dt>
                        <dd className="tabular-nums">{estimate.eligibleUsers}</dd>
                      </div>
                      <div className="flex justify-between text-[#9ca3af]">
                        <dt>Holdout</dt>
                        <dd className="tabular-nums">{estimate.holdoutUsers}</dd>
                      </div>
                      <div className="flex justify-between font-medium text-[#111827] pt-1 border-t border-[#f3f4f6]">
                        <dt>Planned recipients</dt>
                        <dd className="tabular-nums">{estimate.plannedRecipients}</dd>
                      </div>
                      <div className="flex justify-between font-semibold text-[#111827]">
                        <dt>Estimated recipients</dt>
                        <dd className="tabular-nums">{estimate.estimatedRecipients}</dd>
                      </div>
                      <div className="flex justify-between text-[#4b5563]">
                        <dt>Estimated cost</dt>
                        <dd className="tabular-nums">{estimate.estimatedCost}</dd>
                      </div>
                    </dl>
                    <p className="mt-2.5 text-[11px] leading-[1.4] text-[#9ca3af]">
                      Estimates refresh after changes and are cached for 5 minutes. Final audience counts are locked at send time.
                    </p>
                  </div>
                )}
              </div>

              {/* Message Preview */}
              <div className="space-y-3 pt-2">
                <div className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#111827]">
                  <span>Message preview</span>
                  <Info className="h-3.5 w-3.5 text-[#9ca3af]" />
                </div>

                <TelegramPreview
                  botName={selectedChannel?.name ?? "engagelab_julie_campaign2"}
                  avatarLetter={selectedChannel?.avatarLetter ?? "E"}
                  avatarColor={selectedChannel?.avatarColor ?? "#22c55e"}
                  messageHtml={campaign.messageHtml}
                  mediaUrl={campaign.mediaUrl}
                  linkButtons={campaign.linkButtons}
                />

                <div className="flex items-center justify-between pt-1 max-w-[260px]">
                  <span className="text-[11.5px] text-[#d97706]">
                    {campaign.testSentAt ? `Test sent at ${campaign.testSentAt}` : "No test recipients"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSendTestOpen(true)}
                    className="rounded-lg border border-[#e5e7eb] bg-white px-3 py-1.5 text-[12px] font-medium text-[#374151] hover:bg-[#f9fafb]"
                  >
                    Send test
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Live Preview on Step 5 */}
          {step === 5 && (
            <div className="space-y-3">
              <h3 className="text-[13.5px] font-semibold text-[#111827]">Message preview</h3>
              <TelegramPreview
                botName={selectedChannel?.name ?? "engagelab_julie_campaign2"}
                avatarLetter={selectedChannel?.avatarLetter ?? "E"}
                avatarColor={selectedChannel?.avatarColor ?? "#22c55e"}
                messageHtml={campaign.messageHtml}
                mediaUrl={campaign.mediaUrl}
                linkButtons={campaign.linkButtons}
                showMic
              />
            </div>
          )}
        </div>
      </div>

      {/* Send Test Modal */}
      {sendTestOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <form
            onSubmit={handleSendTest}
            className="w-full max-w-[400px] rounded-xl bg-white p-5 shadow-2xl border border-[#eceef2] space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-[#111827]">Send test message</h3>
              <button
                type="button"
                onClick={() => setSendTestOpen(false)}
                className="text-[#9ca3af] hover:text-[#111827]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-[#374151] mb-1.5">
                Telegram test recipient username or chat ID
              </label>
              <input
                type="text"
                required
                value={testRecipient}
                onChange={(e) => setTestRecipient(e.target.value)}
                placeholder="@username"
                className="w-full rounded-lg border border-[#e5e7eb] px-3 py-2 text-[13px] focus:border-[#5e6bfa] focus:outline-none"
              />
              <p className="mt-1.5 text-[11.5px] text-[#9ca3af]">
                Variables will be rendered using sample values (e.g. andi_shop).
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSendTestOpen(false)}
                className="rounded-lg border border-[#e5e7eb] px-3.5 py-1.5 text-[12.5px] text-[#374151] hover:bg-[#f9fafb]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#5e6bfa] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#4c58e8]"
              >
                <Send className="h-3.5 w-3.5" />
                Send test
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
