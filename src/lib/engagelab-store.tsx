"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  Campaign,
  CampaignKind,
  EngageLabState,
  IntegrationChannel,
  OmniEstimate,
  ToastItem,
} from "./engagelab-types";
import { INITIAL_SEED, STORAGE_KEY } from "./engagelab-seed";
import { computeOmniEstimate, createDefaultOmniStructure, isOmnichannel } from "./engagelab-omni";

interface CreateCampaignInput {
  name: string;
  description: string;
  tags: string[];
  kind?: CampaignKind;
}

interface EngageLabStoreContextValue {
  state: EngageLabState;
  hydrated: boolean;
  toasts: ToastItem[];
  showToast: (message: string, variant?: ToastItem["variant"]) => void;
  createCampaign: (input: CreateCampaignInput) => Campaign;
  updateCampaign: (id: string, patch: Partial<Campaign>, logAction?: string) => void;
  copyCampaign: (id: string) => Campaign | null;
  deleteCampaign: (id: string) => void;
  submitCampaign: (id: string) => Campaign | null;
  pauseCampaign: (id: string) => void;
  resumeCampaign: (id: string) => void;
  stopCampaign: (id: string) => void;
  retryCampaign: (id: string) => void;
  cancelSchedule: (id: string) => void;
  dismissAttention: (id: string) => void;
  updateChannel: (id: string, patch: Partial<IntegrationChannel>) => void;
  addChannel: (channel: Omit<IntegrationChannel, "id" | "createdAt">) => IntegrationChannel;
  removeChannel: (id: string) => { ok: boolean; occupying: Campaign[] };
  setProject: (project: string) => void;
  resetDemoData: () => void;
  computeEstimate: (campaign: Campaign) => {
    audienceMembers: number;
    excludedBySegments: number;
    targetUsers: number;
    noTelegramIdentity: number;
    notFollowing: number;
    blocked: number;
    unsubscribed: number;
    eligibleUsers: number;
    holdoutUsers: number;
    plannedRecipients: number;
    estimatedRecipients: number;
    ratePerSec: number;
    estimatedDurationSec: number;
    estimatedCost: string;
  };
  computeOmniEstimate: (campaign: Campaign, pathId?: string | null) => OmniEstimate;
}

const EngageLabStoreContext = createContext<EngageLabStoreContextValue | null>(null);

function nowTimestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function generateCode(): string {
  const digits = Math.floor(10000000 + Math.random() * 89999999);
  return `CP${digits}`;
}

function nextId(campaigns: Campaign[]): string {
  const nextNumericId =
    Math.max(
      204,
      ...campaigns.map((c) => {
        const n = parseInt(c.id, 10);
        return Number.isNaN(n) ? 0 : n;
      })
    ) + 1;
  return String(nextNumericId);
}

function occupyingCampaigns(campaigns: Campaign[], channelId: string): Campaign[] {
  const open: Campaign["status"][] = ["draft", "scheduled", "sending", "in_progress", "paused", "needs_attention"];
  return campaigns.filter((c) => {
    if (!open.includes(c.status)) return false;
    if (c.channelId === channelId) return true;
    return (c.steps ?? []).some((s) => s.channelId === channelId);
  });
}

export function EngageLabStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<EngageLabState>(INITIAL_SEED);
  const [hydrated, setHydrated] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as EngageLabState;
          if (parsed && Array.isArray(parsed.campaigns) && Array.isArray(parsed.channels)) {
            setState(parsed);
          }
        }
      } catch {
        // fallback to seed
      }
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota issues
    }
  }, [state, hydrated]);

  const showToast = useCallback((message: string, variant: ToastItem["variant"] = "default") => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const createCampaign = useCallback((input: CreateCampaignInput): Campaign => {
    const ts = nowTimestamp();
    const kind: CampaignKind = input.kind === "omnichannel" ? "omnichannel" : "single";
    const defaultChannel = state.channels.find((c) => c.channelType === "Telegram Bot") ?? state.channels[0];
    const omni = kind === "omnichannel" ? createDefaultOmniStructure(defaultChannel?.id ?? null) : null;

    const newCampaign: Campaign = {
      id: nextId(state.campaigns),
      code: generateCode(),
      name: input.name.trim() || `Campaign ${ts}`,
      description: input.description.trim(),
      tags: input.tags,
      status: "draft",
      kind,
      messageType: "marketing",
      segmentLogic: "or",
      attentionReason: "Draft, not submitted yet",
      channelType: "Telegram Bot",
      channelId: defaultChannel?.id ?? null,
      audienceMode: kind === "omnichannel" ? "segments" : "followers",
      includeSegmentIds: kind === "omnichannel" ? ["seg-holiday"] : [],
      excludeSegmentIds: [],
      holdoutEnabled: false,
      holdoutPercent: 10,
      messageHtml: "",
      mediaUrl: "",
      linkButtons: [],
      showLinkPreview: true,
      sendSilently: false,
      protectContent: false,
      addUtmParameters: true,
      contentVersion: 1,
      scheduleMode: kind === "omnichannel" ? "scheduled" : "send_now",
      scheduledDate: "2026-12-25",
      scheduledTime: "10:00",
      timezoneMode: "org",
      recurringFrequency: "Weekly",
      recurringWeekdays: ["Fr"],
      recurringEndCondition: "Never",
      paidBroadcast: false,
      trackConversions: false,
      conversionEvent: "",
      attributionWindowDays: 3,
      revenueAttribute: "",
      createdBy: "julie.li@jiguang.cn",
      createdAt: ts,
      updatedAt: ts,
      plannedCount: 0,
      sentCount: null,
      deliveredCount: null,
      clickedCount: null,
      repliedCount: 0,
      blockedCount: 0,
      unsubscribedCount: 0,
      convertedCount: null,
      conversionRate: null,
      conversionRevenue: 0,
      cost: null,
      runs: [],
      activityLog: [
        { id: `al-${Date.now()}`, time: ts, action: "Created", operator: "julie.li@jiguang.cn", details: [kind] },
      ],
      dropOffPlannedToSent: [],
      startDate: "2026-12-25",
      dayCount: 4,
      paths: omni?.paths,
      steps: omni?.steps,
    };

    setState((prev) => ({
      ...prev,
      campaigns: [newCampaign, ...prev.campaigns],
    }));
    showToast(`Draft "${newCampaign.name}" created`, "success");
    return newCampaign;
  }, [state.campaigns, state.channels, showToast]);

  const updateCampaign = useCallback(
    (id: string, patch: Partial<Campaign>, logAction?: string) => {
      const ts = nowTimestamp();
      setState((prev) => ({
        ...prev,
        campaigns: prev.campaigns.map((c) => {
          if (c.id !== id) return c;
          const nextLog = logAction
            ? [
                {
                  id: `al-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                  time: ts,
                  action: logAction,
                  operator: "julie.li@jiguang.cn",
                  details: [`version ${c.contentVersion}`],
                },
                ...c.activityLog,
              ]
            : c.activityLog;
          return {
            ...c,
            ...patch,
            updatedAt: ts,
            activityLog: nextLog,
          };
        }),
      }));
    },
    []
  );

  const copyCampaign = useCallback(
    (id: string): Campaign | null => {
      const src = state.campaigns.find((c) => c.id === id);
      if (!src) return null;
      const ts = nowTimestamp();

      const copy: Campaign = {
        ...src,
        id: nextId(state.campaigns),
        code: generateCode(),
        name: `${src.name} copy`.slice(0, 64),
        status: "draft",
        stoppedPercent: undefined,
        attentionReason: "Draft, not submitted yet",
        createdAt: ts,
        updatedAt: ts,
        createdBy: "julie.li@jiguang.cn",
        sentCount: null,
        deliveredCount: null,
        clickedCount: null,
        convertedCount: null,
        conversionRate: null,
        cost: null,
        runs: [],
        dropOffPlannedToSent: [],
        steps: src.steps?.map((s) => ({
          ...s,
          status: "not_started",
          sentCount: null,
          clickedCount: null,
          convertedCount: null,
          cost: null,
        })),
        activityLog: [
          {
            id: `al-${Date.now()}`,
            time: ts,
            action: "Copied from " + src.code,
            operator: "julie.li@jiguang.cn",
            details: [],
          },
        ],
      };

      setState((prev) => ({
        ...prev,
        campaigns: [copy, ...prev.campaigns],
      }));
      showToast(`Copied to draft "${copy.name}"`, "success");
      return copy;
    },
    [state.campaigns, showToast]
  );

  const deleteCampaign = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        campaigns: prev.campaigns.filter((c) => c.id !== id),
      }));
      showToast("Campaign deleted");
    },
    [showToast]
  );

  const computeEstimate = useCallback(
    (campaign: Campaign) => {
      const ch = state.channels.find((c) => c.id === campaign.channelId);
      const ratePerSec = ch?.ratePerSec ?? 30;
      let audienceMembers = 0;
      let excludedBySegments = 0;

      if (campaign.audienceMode === "followers") {
        audienceMembers = ch?.reachable ?? 0;
      } else {
        audienceMembers = campaign.includeSegmentIds.reduce((sum, segId) => {
          const seg = state.segments.find((s) => s.id === segId);
          return sum + (seg?.count ?? 0);
        }, 0);
        excludedBySegments = Math.min(
          audienceMembers,
          campaign.excludeSegmentIds.reduce((sum, segId) => {
            const seg = state.segments.find((s) => s.id === segId);
            return sum + (seg?.count ?? 0);
          }, 0)
        );
      }

      const targetUsers = Math.max(0, audienceMembers - excludedBySegments);
      const noTelegramIdentity = campaign.audienceMode === "segments" && targetUsers > 10 ? Math.floor(targetUsers * 0.03) : 0;
      const notFollowing = campaign.audienceMode === "segments" && targetUsers > 10 ? Math.floor(targetUsers * 0.04) : 0;
      const blocked = targetUsers > 40 ? Math.floor(targetUsers * 0.01) : 0;
      const unsubscribed = targetUsers > 40 ? Math.floor(targetUsers * 0.02) : 0;
      const eligibleUsers = Math.max(0, targetUsers - noTelegramIdentity - notFollowing - blocked - unsubscribed);
      const holdoutUsers = campaign.holdoutEnabled
        ? Math.floor((eligibleUsers * campaign.holdoutPercent) / 100)
        : 0;
      const plannedRecipients = Math.max(0, eligibleUsers - holdoutUsers);
      const estimatedRecipients = plannedRecipients;
      const estimatedDurationSec = estimatedRecipients === 0 ? 0 : Math.max(1, Math.ceil(estimatedRecipients / ratePerSec));
      const estimatedCost =
        campaign.paidBroadcast && estimatedRecipients > 1000
          ? `$${((estimatedRecipients / 1000) * 0.1).toFixed(2)}`
          : "$0.00 (Free)";

      return {
        audienceMembers,
        excludedBySegments,
        targetUsers,
        noTelegramIdentity,
        notFollowing,
        blocked,
        unsubscribed,
        eligibleUsers,
        holdoutUsers,
        plannedRecipients,
        estimatedRecipients,
        ratePerSec,
        estimatedDurationSec,
        estimatedCost,
      };
    },
    [state.channels, state.segments]
  );

  const computeOmni = useCallback(
    (campaign: Campaign, pathId?: string | null) =>
      computeOmniEstimate(campaign, state.channels, state.segments, pathId),
    [state.channels, state.segments]
  );

  const submitCampaign = useCallback(
    (id: string): Campaign | null => {
      const target = state.campaigns.find((c) => c.id === id);
      if (!target) return null;
      const ts = nowTimestamp();

      if (isOmnichannel(target)) {
        const est = computeOmniEstimate(target, state.channels, state.segments);
        const hasImmediate = (target.steps ?? []).some(
          (s) => s.kind === "primary" && s.scheduleMode === "send_now"
        );
        const nextStatus: Campaign["status"] = hasImmediate ? "sending" : "scheduled";
        const updated: Campaign = {
          ...target,
          status: nextStatus,
          attentionReason: undefined,
          updatedAt: ts,
          plannedCount: est.plannedRecipients,
          steps: (target.steps ?? []).map((s) => ({
            ...s,
            plannedCount: est.channels.find((row) => row.channelType === s.channelType)?.planned ?? s.plannedCount,
            status: hasImmediate && s.kind === "primary" && s.dayOffset === 0 ? "sending" : "not_started",
          })),
          activityLog: [
            {
              id: `al-${Date.now()}`,
              time: ts,
              action: hasImmediate ? "Submitted omnichannel send" : "Confirmed omnichannel schedule",
              operator: "julie.li@jiguang.cn",
              details: [`planned ${est.plannedRecipients}`, `steps ${(target.steps ?? []).length}`],
            },
            ...target.activityLog,
          ],
        };
        setState((prev) => ({
          ...prev,
          campaigns: prev.campaigns.map((c) => (c.id === id ? updated : c)),
        }));
        showToast(
          hasImmediate
            ? `Omnichannel campaign "${updated.name}" is sending`
            : `Omnichannel campaign "${updated.name}" scheduled`,
          "success"
        );
        return updated;
      }

      const est = computeEstimate(target);
      const isNow = target.scheduleMode === "send_now";
      const nextStatus: Campaign["status"] = isNow ? "completed" : "scheduled";

      const newRun = isNow
        ? [
            {
              runNumber: 1,
              status: "Completed" as const,
              startedAt: ts.slice(5),
              endedAt: ts.slice(11),
              planned: est.plannedRecipients,
              sent: est.plannedRecipients,
              delivered: est.plannedRecipients,
              failed: 0,
              skipped: est.holdoutUsers,
              cost: "$0.00",
            },
          ]
        : target.runs;

      const updated: Campaign = {
        ...target,
        status: nextStatus,
        attentionReason: undefined,
        updatedAt: ts,
        plannedCount: est.plannedRecipients,
        sentCount: isNow ? est.plannedRecipients : null,
        deliveredCount: isNow ? est.plannedRecipients : null,
        cost: isNow ? "$0.00" : null,
        runs: newRun,
        activityLog: [
          {
            id: `al-${Date.now()}`,
            time: ts,
            action: isNow ? "Submitted & Sent" : "Confirmed scheduled delivery",
            operator: "julie.li@jiguang.cn",
            details: [`scheduleType ${target.scheduleMode.toUpperCase()}`, `planned ${est.plannedRecipients}`],
          },
          ...target.activityLog,
        ],
      };

      setState((prev) => ({
        ...prev,
        campaigns: prev.campaigns.map((c) => (c.id === id ? updated : c)),
      }));
      showToast(
        isNow ? `Campaign "${updated.name}" sent to ${est.plannedRecipients} users` : `Campaign "${updated.name}" scheduled`,
        "success"
      );
      return updated;
    },
    [state.campaigns, state.channels, state.segments, computeEstimate, showToast]
  );

  const patchStatus = useCallback(
    (id: string, status: Campaign["status"], action: string, extra?: Partial<Campaign>) => {
      const ts = nowTimestamp();
      setState((prev) => ({
        ...prev,
        campaigns: prev.campaigns.map((c) => {
          if (c.id !== id) return c;
          return {
            ...c,
            ...extra,
            status,
            updatedAt: ts,
            activityLog: [
              {
                id: `al-${Date.now()}`,
                time: ts,
                action,
                operator: "julie.li@jiguang.cn",
                details: [],
              },
              ...c.activityLog,
            ],
          };
        }),
      }));
    },
    []
  );

  const pauseCampaign = useCallback(
    (id: string) => {
      patchStatus(id, "paused", "Paused campaign");
      showToast("Campaign paused");
    },
    [patchStatus, showToast]
  );

  const resumeCampaign = useCallback(
    (id: string) => {
      const target = state.campaigns.find((c) => c.id === id);
      const next: Campaign["status"] =
        target && isOmnichannel(target) && (target.steps ?? []).some((s) => s.status === "not_started")
          ? "in_progress"
          : "sending";
      patchStatus(id, next, "Resumed campaign");
      showToast("Campaign resumed", "success");
    },
    [patchStatus, showToast, state.campaigns]
  );

  const stopCampaign = useCallback(
    (id: string) => {
      const target = state.campaigns.find((c) => c.id === id);
      patchStatus(id, "stopped", "Stopped campaign", {
        stoppedPercent: target?.sentCount && target.plannedCount ? Math.round((target.sentCount / target.plannedCount) * 100) : 0,
        steps: target?.steps?.map((s) =>
          s.status === "completed" ? s : { ...s, status: "stopped" }
        ),
      });
      showToast("Campaign stopped");
    },
    [patchStatus, showToast, state.campaigns]
  );

  const retryCampaign = useCallback(
    (id: string) => {
      patchStatus(id, "sending", "Retried failed send");
      showToast("Retry started for unsent recipients", "success");
    },
    [patchStatus, showToast]
  );

  const cancelSchedule = useCallback(
    (id: string) => {
      patchStatus(id, "draft", "Schedule cancelled", { attentionReason: "Draft, not submitted yet" });
      showToast("Schedule cancelled");
    },
    [patchStatus, showToast]
  );

  const dismissAttention = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      dismissedAttentionIds: [...prev.dismissedAttentionIds, id],
    }));
    showToast("Notification dismissed");
  }, [showToast]);

  const updateChannel = useCallback(
    (id: string, patch: Partial<IntegrationChannel>) => {
      setState((prev) => ({
        ...prev,
        channels: prev.channels.map((ch) => (ch.id === id ? { ...ch, ...patch } : ch)),
      }));
      showToast("Channel settings saved", "success");
    },
    [showToast]
  );

  const addChannel = useCallback(
    (channel: Omit<IntegrationChannel, "id" | "createdAt">): IntegrationChannel => {
      const created: IntegrationChannel = {
        ...channel,
        id: `ch-${Date.now()}`,
        createdAt: nowTimestamp(),
      };
      setState((prev) => ({
        ...prev,
        channels: [created, ...prev.channels],
      }));
      showToast(`Connected channel "${created.name}"`, "success");
      return created;
    },
    [showToast]
  );

  const removeChannel = useCallback(
    (id: string) => {
      const occupying = occupyingCampaigns(state.campaigns, id);
      if (occupying.length > 0) {
        showToast("Cannot disable channel: unfinished campaigns still use it (46109)", "error");
        return { ok: false, occupying };
      }
      setState((prev) => ({
        ...prev,
        channels: prev.channels.filter((ch) => ch.id !== id),
      }));
      showToast("Channel removed");
      return { ok: true, occupying: [] };
    },
    [showToast, state.campaigns]
  );

  const setProject = useCallback(
    (project: string) => {
      setState((prev) => ({ ...prev, project }));
      showToast(`Switched project to ${project}`);
    },
    [showToast]
  );

  const resetDemoData = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem("engagelab-campaign-clone-v1");
    } catch {
      // ignore
    }
    setState(INITIAL_SEED);
    showToast("Demo data reset to initial QA snapshot", "success");
  }, [showToast]);

  return (
    <EngageLabStoreContext.Provider
      value={{
        state,
        hydrated,
        toasts,
        showToast,
        createCampaign,
        updateCampaign,
        copyCampaign,
        deleteCampaign,
        submitCampaign,
        pauseCampaign,
        resumeCampaign,
        stopCampaign,
        retryCampaign,
        cancelSchedule,
        dismissAttention,
        updateChannel,
        addChannel,
        removeChannel,
        setProject,
        resetDemoData,
        computeEstimate,
        computeOmniEstimate: computeOmni,
      }}
    >
      {children}
      <div className="fixed top-4 right-5 z-[100] flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-lg px-3.5 py-2 text-[13px] font-medium shadow-lg border transition-all ${
              t.variant === "success"
                ? "bg-[#111827] text-white border-[#1f2937]"
                : t.variant === "error"
                ? "bg-red-600 text-white border-red-700"
                : "bg-[#111827] text-white border-[#1f2937]"
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </EngageLabStoreContext.Provider>
  );
}

export function useEngageLabStore() {
  const ctx = useContext(EngageLabStoreContext);
  if (!ctx) {
    throw new Error("useEngageLabStore must be used within EngageLabStoreProvider");
  }
  return ctx;
}
