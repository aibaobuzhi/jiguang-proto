"use client";

import React, { useMemo, useState, use, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Settings,
  Send,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { useEngageLabStore } from "@/lib/engagelab-store";
import {
  Campaign,
  CampaignPath,
  CampaignStep,
  ChannelType,
  FollowUpFilter,
} from "@/lib/engagelab-types";
import {
  CHANNEL_CAPABILITIES,
  COMING_SOON_CHANNELS,
  FILTER_LABELS,
  LIT_CHANNELS,
  contentReady,
  defaultAbTest,
  defaultPath,
  emptyStep,
  isOmnichannel,
  stepDate,
  stepReviewIssues,
} from "@/lib/engagelab-omni";
import { CampaignStatusBadge } from "@/components/status-badge";
import { ChannelIcon } from "@/components/channel-icons";
import { ChannelPreview } from "@/components/channel-previews";
import { CONVERSION_EVENTS, REVENUE_ATTRIBUTES } from "@/lib/engagelab-seed";

type DrawerTab = "content" | "settings" | "review";

export default function OmnichannelCanvasPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const {
    state,
    updateCampaign,
    submitCampaign,
    computeOmniEstimate,
    showToast,
  } = useEngageLabStore();

  const campaign = state.campaigns.find((c) => c.id === id);
  const [selectedStepId, setSelectedStepId] = useState<string | null>(campaign?.steps?.[0]?.id ?? null);
  const [selectedPathId, setSelectedPathId] = useState<string | null>(campaign?.paths?.[0]?.id ?? null);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>("content");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [testOpen, setTestOpen] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [checked, setChecked] = useState(false);
  const [addMenu, setAddMenu] = useState<{ pathId: string; day: number } | null>(null);
  const idSeq = useRef(1000);
  const nextLocalId = (prefix: string) => {
    idSeq.current += 1;
    return `${prefix}-n${idSeq.current}`;
  };

  const editable =
    campaign &&
    (campaign.status === "draft" || campaign.status === "scheduled" || campaign.status === "paused");

  const estimate = useMemo(
    () => (campaign ? computeOmniEstimate(campaign, selectedPathId) : null),
    [campaign, computeOmniEstimate, selectedPathId]
  );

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

  if (!isOmnichannel(campaign)) {
    router.replace(`/campaign/${campaign.id}/edit`);
    return null;
  }

  const paths = campaign.paths ?? [];
  const steps = campaign.steps ?? [];
  const dayCount = campaign.dayCount ?? 4;
  const selectedStep = steps.find((s) => s.id === selectedStepId) ?? null;
  const selectedAccount = state.channels.find((c) => c.id === selectedStep?.channelId);

  const patch = (partial: Partial<Campaign>, log?: string) => {
    updateCampaign(campaign.id, partial, log);
    setChecked(false);
    setConfirmed(false);
  };

  const patchStep = (stepId: string, partial: Partial<CampaignStep>) => {
    patch({
      steps: steps.map((s) => (s.id === stepId ? { ...s, ...partial } : s)),
    });
  };

  const addPath = () => {
    if (paths.length >= 5) {
      showToast("A campaign can have at most 5 paths", "error");
      return;
    }
    const path = defaultPath(nextLocalId("path"));
    path.name = `Path ${paths.length + 1}`;
    path.includeSegmentIds = [];
    patch({ paths: [...paths, path] });
    setSelectedPathId(path.id);
  };

  const copyPath = (path: CampaignPath) => {
    if (paths.length >= 5) return;
    const newId = nextLocalId("path");
    const clonedSteps = steps
      .filter((s) => s.pathId === path.id)
      .map((s) => ({ ...s, id: nextLocalId("step"), pathId: newId }));
    patch({
      paths: [...paths, { ...path, id: newId, name: `${path.name} copy` }],
      steps: [...steps, ...clonedSteps],
    });
  };

  const deletePath = (pathId: string) => {
    if (paths.length <= 1) {
      showToast("Keep at least one path", "error");
      return;
    }
    patch({
      paths: paths.filter((p) => p.id !== pathId),
      steps: steps.filter((s) => s.pathId !== pathId),
    });
  };

  const addStep = (pathId: string, day: number, kind: "primary" | "follow_up", channelType: ChannelType) => {
    const pathSteps = steps.filter((s) => s.pathId === pathId);
    if (pathSteps.length >= 10) {
      showToast("A path can have at most 10 steps", "error");
      return;
    }
    const parent = [...pathSteps].sort((a, b) => a.dayOffset - b.dayOffset).at(-1);
    const account = state.channels.find((c) => c.channelType === channelType);
    const step = emptyStep({
      id: nextLocalId("step"),
      pathId,
      kind,
      name: kind === "follow_up" ? `${channelType} follow-up` : `${channelType} primary`,
      channelType,
      channelId: account?.id ?? null,
      dayOffset: day,
      parentStepId: kind === "follow_up" ? parent?.id ?? null : null,
      filters: kind === "follow_up" ? ["not_clicked"] : [],
      scheduledDate: campaign.startDate || campaign.scheduledDate,
    });
    patch({ steps: [...steps, step], dayCount: Math.max(dayCount, day + 1) });
    setSelectedStepId(step.id);
    setSelectedPathId(pathId);
    setAddMenu(null);
    setDrawerTab("content");
  };

  const addFollowUp = (parent: CampaignStep) => {
    const nextDay = parent.dayOffset + 1;
    if (nextDay >= dayCount) {
      patch({ dayCount: nextDay + 1 });
    }
    addStep(parent.pathId, nextDay, "follow_up", parent.channelType);
  };

  const allIssues = steps.flatMap((s) => stepReviewIssues(campaign, s).map((msg) => ({ step: s, msg })));
  if (paths.some((p) => p.audienceMode === "segments" && p.includeSegmentIds.length === 0)) {
    allIssues.push({
      step: steps[0],
      msg: "Each path using audience segments needs at least one include segment.",
    });
  }

  const handleSubmit = () => {
    if (allIssues.length > 0) {
      showToast("Fix required checks before submitting", "error");
      setReviewOpen(true);
      return;
    }
    if (!checked || !confirmed) {
      showToast("Save and check, then confirm send", "error");
      return;
    }
    submitCampaign(campaign.id);
    router.push(`/campaign/${campaign.id}`);
  };

  return (
    <div className="flex flex-col min-h-[calc(100vh-16px)]">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-[#f0f1f5]">
        <div className="flex items-center gap-2 min-w-0">
          <Link href="/campaign" className="rounded-md p-1 text-[#374151] hover:bg-[#f3f4f6]">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-[16px] font-semibold text-[#111827] truncate">{campaign.name}</h1>
              <CampaignStatusBadge status={campaign.status} />
              <span className="rounded bg-[#eef0ff] px-1.5 py-0.5 text-[10.5px] font-medium text-[#4c58e8]">
                Omnichannel
              </span>
            </div>
            <div className="text-[11.5px] text-[#9ca3af]">{campaign.code}</div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] px-3 py-1.5 text-[12.5px] text-[#374151] hover:bg-[#f9fafb]"
          >
            <Settings className="h-3.5 w-3.5" />
            Campaign settings
          </button>
          <button
            type="button"
            onClick={() => setTestOpen(true)}
            className="rounded-lg border border-[#e5e7eb] px-3 py-1.5 text-[12.5px] text-[#374151] hover:bg-[#f9fafb]"
          >
            Send test
          </button>
          {editable && (
            <>
              <button
                type="button"
                onClick={() => {
                  updateCampaign(campaign.id, { contentVersion: campaign.contentVersion + 1 }, "Saved draft");
                  showToast("Draft saved", "success");
                }}
                className="rounded-lg border border-[#e5e7eb] px-3 py-1.5 text-[12.5px] text-[#374151] hover:bg-[#f9fafb]"
              >
                Save draft
              </button>
              <button
                type="button"
                onClick={() => {
                  setChecked(true);
                  setReviewOpen(true);
                }}
                className="rounded-lg bg-[#5e6bfa] px-3 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#4c58e8]"
              >
                Save and check
              </button>
            </>
          )}
          {!editable && (
            <Link
              href={`/campaign/${campaign.id}`}
              className="rounded-lg bg-[#5e6bfa] px-3 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#4c58e8]"
            >
              View report
            </Link>
          )}
        </div>
      </div>

      <div className="flex flex-1 min-h-0">
        {selectedStep && (
          <aside className="w-[340px] shrink-0 border-r border-[#f0f1f5] bg-white overflow-y-auto">
            <div className="flex border-b border-[#f0f1f5]">
              {(
                [
                  { key: "content", label: "Content" },
                  { key: "settings", label: "Settings" },
                  { key: "review", label: "Review" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setDrawerTab(tab.key)}
                  className={`flex-1 py-2.5 text-[12.5px] ${
                    drawerTab === tab.key ? "font-semibold text-[#111827] border-b-2 border-[#111827]" : "text-[#6b7280]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="p-4 space-y-3">
              <div className="text-[13px] font-semibold text-[#111827]">{selectedStep.name}</div>
              {drawerTab === "content" && (
                <ContentTab
                  step={selectedStep}
                  editable={Boolean(editable)}
                  onChange={(partial) => patchStep(selectedStep.id, partial)}
                />
              )}
              {drawerTab === "settings" && (
                <SettingsTab
                  campaign={campaign}
                  step={selectedStep}
                  channels={state.channels}
                  steps={steps}
                  editable={Boolean(editable)}
                  onChange={(partial) => patchStep(selectedStep.id, partial)}
                />
              )}
              {drawerTab === "review" && (
                <div className="space-y-2">
                  {stepReviewIssues(campaign, selectedStep).length === 0 ? (
                    <div className="flex items-center gap-2 text-[12.5px] text-[#16a34a]">
                      <CheckCircle2 className="h-4 w-4" />
                      This step is ready.
                    </div>
                  ) : (
                    stepReviewIssues(campaign, selectedStep).map((issue) => (
                      <div key={issue} className="flex items-start gap-2 text-[12.5px] text-[#b45309]">
                        <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                        {issue}
                      </div>
                    ))
                  )}
                </div>
              )}
              <div className="pt-2">
                <div className="text-[12px] font-medium text-[#6b7280] mb-2">Preview</div>
                <ChannelPreview step={selectedStep} accountName={selectedAccount?.name ?? selectedStep.channelType} />
              </div>
            </div>
          </aside>
        )}

        <div className="flex-1 min-w-0 overflow-x-auto overflow-y-auto bg-[#fafafb]" style={{ backgroundImage: "linear-gradient(#eaecf0 1px, transparent 1px), linear-gradient(90deg, #eaecf0 1px, transparent 1px)", backgroundSize: "24px 24px" }}>
          <div className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="text-[12.5px] text-[#6b7280]">
                Timeline starts {campaign.startDate || campaign.scheduledDate} · Day 1–{dayCount}
              </div>
              {editable && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => patch({ dayCount: dayCount + 1 })}
                    className="rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1 text-[12px]"
                  >
                    Add day
                  </button>
                  <button
                    type="button"
                    onClick={addPath}
                    className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#e5e7eb] px-2.5 py-1 text-[12px]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add path
                  </button>
                </div>
              )}
            </div>

            <div className="min-w-[1100px]">
              <div className="grid gap-2 mb-2" style={{ gridTemplateColumns: `220px repeat(${dayCount}, minmax(180px, 1fr))` }}>
                <div />
                {Array.from({ length: dayCount }, (_, i) => (
                  <div key={i} className="text-[11.5px] font-medium text-[#6b7280] px-1">
                    Day {i + 1}
                  </div>
                ))}
              </div>

              {paths.map((path) => (
                <div
                  key={path.id}
                  className="grid gap-2 mb-3"
                  style={{ gridTemplateColumns: `220px repeat(${dayCount}, minmax(180px, 1fr))` }}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedPathId(path.id)}
                    className={`rounded-xl border bg-white p-3 text-left ${
                      selectedPathId === path.id ? "border-[#5e6bfa]" : "border-[#eceef2]"
                    }`}
                  >
                    <div className="text-[12.5px] font-semibold text-[#111827]">{path.name}</div>
                    <div className="mt-1 text-[11px] text-[#6b7280]">
                      {path.audienceMode === "followers"
                        ? "Channel followers"
                        : path.includeSegmentIds
                            .map((sid) => state.segments.find((s) => s.id === sid)?.name)
                            .filter(Boolean)
                            .join(", ") || "Select segments"}
                    </div>
                    {editable && (
                      <div className="mt-2 flex items-center gap-2 text-[11px]">
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            copyPath(path);
                          }}
                          className="text-[#5e6bfa]"
                        >
                          Copy
                        </span>
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            deletePath(path.id);
                          }}
                          className="text-[#6b7280]"
                        >
                          Delete
                        </span>
                      </div>
                    )}
                    {selectedPathId === path.id && editable && (
                      <div className="mt-2 space-y-1" onClick={(e) => e.stopPropagation()}>
                        <select
                          aria-label="Path audience source"
                          value={path.audienceMode}
                          onChange={(e) =>
                            patch({
                              paths: paths.map((p) =>
                                p.id === path.id
                                  ? { ...p, audienceMode: e.target.value as CampaignPath["audienceMode"] }
                                  : p
                              ),
                            })
                          }
                          className="w-full rounded border border-[#e5e7eb] px-1.5 py-1 text-[11px]"
                        >
                          <option value="segments">MA segments</option>
                          <option value="followers">Channel followers</option>
                        </select>
                        {path.audienceMode === "segments" && (
                          <select
                            aria-label="Include segment"
                            value={path.includeSegmentIds[0] ?? ""}
                            onChange={(e) =>
                              patch({
                                paths: paths.map((p) =>
                                  p.id === path.id ? { ...p, includeSegmentIds: e.target.value ? [e.target.value] : [] } : p
                                ),
                              })
                            }
                            className="w-full rounded border border-[#e5e7eb] px-1.5 py-1 text-[11px]"
                          >
                            <option value="">Include segment</option>
                            {state.segments.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.name} ({s.count})
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    )}
                  </button>

                  {Array.from({ length: dayCount }, (_, day) => {
                    const cellSteps = steps.filter((s) => s.pathId === path.id && s.dayOffset === day);
                    return (
                      <div key={day} className="min-h-[120px] rounded-xl border border-dashed border-[#e5e7eb] bg-white/70 p-1.5 space-y-1.5">
                        {cellSteps.map((step) => {
                          const ready = contentReady(step);
                          return (
                            <button
                              key={step.id}
                              type="button"
                              onClick={() => {
                                setSelectedStepId(step.id);
                                setSelectedPathId(path.id);
                              }}
                              className={`w-full rounded-xl border bg-white p-2 text-left ${
                                selectedStepId === step.id ? "border-[#5e6bfa] shadow-sm" : "border-[#eceef2]"
                              }`}
                            >
                              <div className="flex items-center gap-1.5">
                                <ChannelIcon type={step.channelType} className="h-3.5 w-3.5" />
                                <span className="text-[11.5px] font-semibold text-[#111827] truncate">{step.name}</span>
                              </div>
                              <div className="mt-1 text-[10.5px] text-[#6b7280]">
                                {step.kind === "follow_up"
                                  ? step.followUpTiming === "relative"
                                    ? `+${step.delayValue}${step.delayUnit === "hours" ? "h" : "d"}`
                                    : `${stepDate(campaign, step)} ${step.scheduledTime}`
                                  : step.scheduledTime}
                              </div>
                              <div className="mt-1 flex flex-wrap gap-1">
                                <span className="rounded bg-[#f3f4f6] px-1 text-[10px] text-[#6b7280]">
                                  {step.kind === "follow_up" ? "Follow-up" : "Primary"}
                                </span>
                                {step.filters.filter((f) => f !== "none").map((f) => (
                                  <span key={f} className="rounded bg-[#eef0ff] px-1 text-[10px] text-[#4c58e8]">
                                    {FILTER_LABELS[f]}
                                  </span>
                                ))}
                                {step.abTest.enabled && (
                                  <span className="rounded bg-[#fff7ed] px-1 text-[10px] text-[#c2410c]">A/B</span>
                                )}
                                <span
                                  className={`rounded px-1 text-[10px] ${
                                    ready === "ready"
                                      ? "bg-[#ecfdf3] text-[#15803d]"
                                      : ready === "warning"
                                      ? "bg-[#fffbeb] text-[#b45309]"
                                      : "bg-[#fef2f2] text-[#b91c1c]"
                                  }`}
                                >
                                  {ready}
                                </span>
                              </div>
                              {editable && (
                                <div className="mt-1.5 flex items-center gap-2 text-[10.5px]">
                                  <span
                                    role="button"
                                    tabIndex={0}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      addFollowUp(step);
                                    }}
                                    className="text-[#5e6bfa]"
                                  >
                                    Follow-up
                                  </span>
                                  <span
                                    role="button"
                                    tabIndex={0}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      patch({ steps: steps.filter((s) => s.id !== step.id) });
                                    }}
                                    className="text-[#6b7280]"
                                  >
                                    Delete
                                  </span>
                                </div>
                              )}
                            </button>
                          );
                        })}
                        {editable && (
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => setAddMenu({ pathId: path.id, day })}
                              className="w-full rounded-lg border border-dashed border-[#d1d5db] py-1 text-[11px] text-[#6b7280] hover:border-[#5e6bfa] hover:text-[#5e6bfa]"
                            >
                              + Add
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside className="w-[280px] shrink-0 border-l border-[#f0f1f5] bg-white overflow-y-auto p-4 space-y-3">
          <div className="text-[13.5px] font-semibold text-[#111827]">Audience estimate</div>
          <p className="text-[11.5px] text-[#6b7280]">
            {selectedPathId ? "Scoped to the selected path" : "Whole campaign"} · Holdout is assigned once per user across every step.
          </p>
          {estimate && (
            <>
              <dl className="space-y-1.5 text-[12.5px]">
                <div className="flex justify-between"><dt className="text-[#6b7280]">Target users</dt><dd className="tabular-nums font-medium">{estimate.targetUsers.toLocaleString()}</dd></div>
                <div className="flex justify-between"><dt className="text-[#6b7280]">Reachable (deduped)</dt><dd className="tabular-nums font-medium">{estimate.reachableDeduped.toLocaleString()}</dd></div>
                <div className="flex justify-between"><dt className="text-[#6b7280]">Unreachable on all channels</dt><dd className="tabular-nums">{estimate.unreachableAll.toLocaleString()}</dd></div>
                <div className="flex justify-between"><dt className="text-[#6b7280]">Holdout</dt><dd className="tabular-nums">{estimate.holdoutUsers.toLocaleString()}</dd></div>
                <div className="flex justify-between font-semibold"><dt>Planned</dt><dd className="tabular-nums">{estimate.plannedRecipients.toLocaleString()}</dd></div>
              </dl>
              {estimate.sampled && (
                <div className="rounded-lg bg-[#fffbeb] px-2 py-1.5 text-[11px] text-[#b45309]">Sampled estimate</div>
              )}
              <div className="space-y-2 pt-2 border-t border-[#f3f4f6]">
                {estimate.channels.map((row) => (
                  <details key={row.channelType} className="rounded-lg border border-[#f0f1f5] p-2">
                    <summary className="cursor-pointer text-[12px] font-medium text-[#111827] flex items-center gap-1.5">
                      <ChannelIcon type={row.channelType} className="h-3.5 w-3.5" />
                      {row.channelType}
                    </summary>
                    <dl className="mt-2 space-y-1 text-[11.5px] text-[#4b5563]">
                      <div className="flex justify-between"><dt>Has identity</dt><dd>{row.hasIdentity.toLocaleString()}</dd></div>
                      <div className="flex justify-between"><dt>Eligible</dt><dd>{row.eligible.toLocaleString()}</dd></div>
                      <div className="flex justify-between"><dt>Planned</dt><dd>{row.planned.toLocaleString()}</dd></div>
                      <div className="flex justify-between"><dt>No identity</dt><dd>{row.noIdentity.toLocaleString()}</dd></div>
                      <div className="flex justify-between"><dt>Not following</dt><dd>{row.notFollowing.toLocaleString()}</dd></div>
                      <div className="flex justify-between"><dt>Blocked</dt><dd>{row.blocked.toLocaleString()}</dd></div>
                      <div className="flex justify-between"><dt>Unsubscribed</dt><dd>{row.unsubscribed.toLocaleString()}</dd></div>
                      <div className="flex justify-between"><dt>Est. cost</dt><dd>{row.estimatedCost}</dd></div>
                    </dl>
                  </details>
                ))}
              </div>
            </>
          )}
        </aside>
      </div>

      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <div className="w-full max-w-[480px] rounded-xl bg-white p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold">Campaign settings</h3>
              <button type="button" onClick={() => setSettingsOpen(false)} className="text-[#6b7280]">Close</button>
            </div>
            <label className="block text-[12.5px]">
              Start date
              <input
                type="date"
                value={campaign.startDate || campaign.scheduledDate}
                onChange={(e) => patch({ startDate: e.target.value, scheduledDate: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#e5e7eb] px-3 py-1.5 text-[13px]"
              />
            </label>
            <label className="flex items-center gap-2 text-[12.5px]">
              <input
                type="checkbox"
                checked={campaign.holdoutEnabled}
                onChange={(e) => patch({ holdoutEnabled: e.target.checked })}
              />
              Holdout control group
            </label>
            {campaign.holdoutEnabled && (
              <input
                type="number"
                min={1}
                max={20}
                value={campaign.holdoutPercent}
                onChange={(e) => patch({ holdoutPercent: Math.min(20, Math.max(1, Number(e.target.value) || 10)) })}
                className="w-full rounded-lg border border-[#e5e7eb] px-3 py-1.5 text-[13px]"
              />
            )}
            <label className="flex items-center gap-2 text-[12.5px]">
              <input
                type="checkbox"
                checked={campaign.trackConversions}
                onChange={(e) => patch({ trackConversions: e.target.checked })}
              />
              Track conversions
            </label>
            {campaign.trackConversions && (
              <>
                <select
                  value={campaign.conversionEvent}
                  onChange={(e) => patch({ conversionEvent: e.target.value })}
                  className="w-full rounded-lg border border-[#e5e7eb] px-3 py-1.5 text-[13px]"
                >
                  <option value="">Select event</option>
                  {CONVERSION_EVENTS.map((ev) => (
                    <option key={ev} value={ev}>{ev}</option>
                  ))}
                </select>
                <select
                  value={campaign.revenueAttribute}
                  onChange={(e) => patch({ revenueAttribute: e.target.value })}
                  className="w-full rounded-lg border border-[#e5e7eb] px-3 py-1.5 text-[13px]"
                >
                  <option value="">Revenue attribute</option>
                  {REVENUE_ATTRIBUTES.map((ev) => (
                    <option key={ev} value={ev}>{ev}</option>
                  ))}
                </select>
              </>
            )}
            {campaign.holdoutEnabled && !campaign.trackConversions && (
              <p className="text-[12px] text-[#b45309]">Holdout is on, but conversion tracking is off.</p>
            )}
          </div>
        </div>
      )}

      {addMenu && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <div className="w-full max-w-[320px] rounded-xl border border-[#eceef2] bg-white p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[14px] font-semibold text-[#111827]">Add message step</h3>
              <button type="button" onClick={() => setAddMenu(null)} className="text-[12.5px] text-[#6b7280]">
                Close
              </button>
            </div>
            <div className="space-y-1">
              {LIT_CHANNELS.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() =>
                    addStep(
                      addMenu.pathId,
                      addMenu.day,
                      steps.some((s) => s.pathId === addMenu.pathId) ? "follow_up" : "primary",
                      ch
                    )
                  }
                  className="w-full rounded-lg px-3 py-2 text-left text-[13px] text-[#111827] hover:bg-[#f3f4f6]"
                >
                  {ch}
                </button>
              ))}
              {COMING_SOON_CHANNELS.map((ch) => (
                <div key={ch} className="px-3 py-2 text-[13px] text-[#9ca3af]">
                  {ch} · Coming soon
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {reviewOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/35">
          <div className="h-full w-full max-w-[420px] bg-white p-5 overflow-y-auto space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold">Pre-send checks</h3>
              <button type="button" onClick={() => setReviewOpen(false)}>Close</button>
            </div>
            {allIssues.length === 0 ? (
              <p className="text-[13px] text-[#16a34a]">All required checks passed.</p>
            ) : (
              allIssues.map((issue, idx) => (
                <button
                  key={`${issue.msg}-${idx}`}
                  type="button"
                  onClick={() => {
                    if (issue.step) setSelectedStepId(issue.step.id);
                    setReviewOpen(false);
                  }}
                  className="w-full rounded-lg border border-[#fde6c4] bg-[#fff8ed] px-3 py-2 text-left text-[12.5px] text-[#b45309]"
                >
                  {issue.step?.name ? `${issue.step.name}: ` : ""}
                  {issue.msg}
                </button>
              ))
            )}
            <label className="flex items-start gap-2 text-[12.5px]">
              <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
              I have reviewed audience, content, send time and cost, and confirm sending this campaign.
            </label>
            <button
              type="button"
              onClick={handleSubmit}
              className="w-full rounded-lg bg-[#5e6bfa] py-2 text-[13px] font-medium text-white"
            >
              Submit campaign
            </button>
          </div>
        </div>
      )}

      {testOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <div className="w-full max-w-[400px] rounded-xl bg-white p-5 space-y-3">
            <h3 className="text-[15px] font-semibold">Send test</h3>
            <p className="text-[12.5px] text-[#6b7280]">
              Test messages go to each channel’s test recipients, skip tracking short links, and are excluded from reports.
            </p>
            <button
              type="button"
              onClick={() => {
                updateCampaign(campaign.id, { testSentAt: new Date().toISOString().slice(0, 16).replace("T", " ") }, "Sent test");
                showToast("Test messages accepted", "success");
                setTestOpen(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#5e6bfa] px-3 py-1.5 text-[12.5px] text-white"
            >
              <Send className="h-3.5 w-3.5" />
              Send all steps
            </button>
            <button type="button" onClick={() => setTestOpen(false)} className="ml-2 text-[12.5px] text-[#6b7280]">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ContentTab({
  step,
  editable,
  onChange,
}: {
  step: CampaignStep;
  editable: boolean;
  onChange: (partial: Partial<CampaignStep>) => void;
}) {
  return (
    <div className="space-y-2.5">
      <input
        disabled={!editable}
        value={step.name}
        onChange={(e) => onChange({ name: e.target.value })}
        className="w-full rounded-lg border border-[#e5e7eb] px-2.5 py-1.5 text-[12.5px]"
      />
      {step.channelType === "Email" && (
        <>
          <input
            disabled={!editable}
            placeholder="Subject"
            value={step.emailSubject}
            onChange={(e) => onChange({ emailSubject: e.target.value })}
            className="w-full rounded-lg border border-[#e5e7eb] px-2.5 py-1.5 text-[12.5px]"
          />
          <input
            disabled={!editable}
            placeholder="Preview text"
            value={step.emailPreview}
            onChange={(e) => onChange({ emailPreview: e.target.value })}
            className="w-full rounded-lg border border-[#e5e7eb] px-2.5 py-1.5 text-[12.5px]"
          />
        </>
      )}
      {step.channelType === "SMS" && (
        <textarea
          disabled={!editable}
          rows={4}
          value={step.smsBody}
          onChange={(e) => onChange({ smsBody: e.target.value, messageHtml: e.target.value })}
          className="w-full rounded-lg border border-[#e5e7eb] px-2.5 py-1.5 text-[12.5px]"
        />
      )}
      {step.channelType === "WhatsApp" && (
        <select
          disabled={!editable}
          value={step.whatsappTemplate}
          onChange={(e) => onChange({ whatsappTemplate: e.target.value, messageHtml: e.target.value ? `Template ${e.target.value}` : "" })}
          className="w-full rounded-lg border border-[#e5e7eb] px-2.5 py-1.5 text-[12.5px]"
        >
          <option value="">Select approved template</option>
          <option value="holiday_vip_offer_v3">holiday_vip_offer_v3</option>
          <option value="cart_rescue_v1">cart_rescue_v1</option>
        </select>
      )}
      {(step.channelType === "Telegram Bot" || step.channelType === "Email" || step.channelType === "App Push" || step.channelType === "Web Push") && (
        <textarea
          disabled={!editable}
          rows={5}
          value={step.messageHtml}
          onChange={(e) => onChange({ messageHtml: e.target.value })}
          className="w-full rounded-lg border border-[#e5e7eb] px-2.5 py-1.5 text-[12.5px]"
        />
      )}
      <label className="flex items-center gap-2 text-[12.5px]">
        <input
          type="checkbox"
          disabled={!editable}
          checked={step.abTest.enabled}
          onChange={(e) =>
            onChange({
              abTest: { ...(step.abTest.enabled ? step.abTest : defaultAbTest()), enabled: e.target.checked },
            })
          }
        />
        Enable experiment
      </label>
      {step.abTest.enabled && (
        <div className="rounded-lg border border-[#eceef2] p-2.5 space-y-2">
          <select
            disabled={!editable}
            value={step.abTest.type}
            onChange={(e) => onChange({ abTest: { ...step.abTest, type: e.target.value as "content" | "send_time" } })}
            className="w-full rounded border border-[#e5e7eb] px-2 py-1 text-[12px]"
          >
            <option value="content">Content A/B test</option>
            <option value="send_time">Send Time Test</option>
          </select>
          <label className="block text-[11.5px] text-[#6b7280]">
            Test traffic {step.abTest.testTrafficPercent}%
            <input
              type="range"
              min={10}
              max={100}
              disabled={!editable}
              value={step.abTest.testTrafficPercent}
              onChange={(e) => onChange({ abTest: { ...step.abTest, testTrafficPercent: Number(e.target.value) } })}
              className="w-full"
            />
          </label>
          <select
            disabled={!editable}
            value={step.abTest.winnerMetric}
            onChange={(e) =>
              onChange({
                abTest: { ...step.abTest, winnerMetric: e.target.value as CampaignStep["abTest"]["winnerMetric"] },
              })
            }
            className="w-full rounded border border-[#e5e7eb] px-2 py-1 text-[12px]"
          >
            <option value="click_rate">Winner: click rate</option>
            <option value="conversion_rate">Winner: conversion rate</option>
            <option value="open_rate" disabled={!CHANNEL_CAPABILITIES[step.channelType].open}>
              Winner: open rate
            </option>
          </select>
          <label className="block text-[11.5px] text-[#6b7280]">
            Evaluation window (hours)
            <input
              type="number"
              min={1}
              max={168}
              disabled={!editable}
              value={step.abTest.evaluationWindowHours}
              onChange={(e) => onChange({ abTest: { ...step.abTest, evaluationWindowHours: Number(e.target.value) || 4 } })}
              className="mt-1 w-full rounded border border-[#e5e7eb] px-2 py-1 text-[12px]"
            />
          </label>
          {step.abTest.variations.map((v, idx) => (
            <div key={v.id} className="space-y-1">
              <div className="text-[11.5px] font-medium">Variation {v.label}</div>
              {step.abTest.type === "send_time" ? (
                <input
                  type="time"
                  disabled={!editable}
                  value={v.sendTime ?? "10:00"}
                  onChange={(e) => {
                    const variations = step.abTest.variations.map((item, i) =>
                      i === idx ? { ...item, sendTime: e.target.value } : item
                    );
                    onChange({ abTest: { ...step.abTest, variations } });
                  }}
                  className="w-full rounded border border-[#e5e7eb] px-2 py-1 text-[12px]"
                />
              ) : (
                <textarea
                  disabled={!editable}
                  rows={2}
                  value={v.messageHtml}
                  onChange={(e) => {
                    const variations = step.abTest.variations.map((item, i) =>
                      i === idx ? { ...item, messageHtml: e.target.value } : item
                    );
                    onChange({ abTest: { ...step.abTest, variations } });
                  }}
                  className="w-full rounded border border-[#e5e7eb] px-2 py-1 text-[12px]"
                />
              )}
            </div>
          ))}
          {step.abTest.variations.length < 4 && editable && (
            <button
              type="button"
              onClick={() => {
                const label = String.fromCharCode(65 + step.abTest.variations.length);
                onChange({
                  abTest: {
                    ...step.abTest,
                    variations: [
                      ...step.abTest.variations,
                      { id: `var-${label.toLowerCase()}`, label, messageHtml: "", sendTime: "10:00" },
                    ],
                  },
                });
              }}
              className="text-[12px] text-[#5e6bfa]"
            >
              Add variation
            </button>
          )}
          <p className="text-[11px] text-[#6b7280]">
            Holdout is removed first. Remaining users enter the experiment; leftover traffic waits for the winner.
          </p>
        </div>
      )}
    </div>
  );
}

function SettingsTab({
  campaign,
  step,
  channels,
  steps,
  editable,
  onChange,
}: {
  campaign: Campaign;
  step: CampaignStep;
  channels: { id: string; name: string; channelType: ChannelType }[];
  steps: CampaignStep[];
  editable: boolean;
  onChange: (partial: Partial<CampaignStep>) => void;
}) {
  const parentOptions = steps.filter((s) => s.pathId === step.pathId && s.id !== step.id);
  const parent = steps.find((s) => s.id === step.parentStepId);
  const toggleFilter = (filter: FollowUpFilter) => {
    const has = step.filters.includes(filter);
    onChange({ filters: has ? step.filters.filter((f) => f !== filter) : [...step.filters.filter((f) => f !== "none"), filter] });
  };

  return (
    <div className="space-y-2.5">
      <select
        disabled={!editable}
        value={step.channelId ?? ""}
        onChange={(e) => {
          const ch = channels.find((c) => c.id === e.target.value);
          onChange({ channelId: e.target.value || null, channelType: ch?.channelType ?? step.channelType });
        }}
        className="w-full rounded-lg border border-[#e5e7eb] px-2.5 py-1.5 text-[12.5px]"
      >
        <option value="">Select account</option>
        {channels
          .filter((c) => LIT_CHANNELS.includes(c.channelType))
          .map((c) => (
            <option key={c.id} value={c.id}>
              {c.channelType} · {c.name}
            </option>
          ))}
      </select>

      {step.kind === "primary" ? (
        <select
          disabled={!editable}
          value={step.scheduleMode}
          onChange={(e) => onChange({ scheduleMode: e.target.value as CampaignStep["scheduleMode"] })}
          className="w-full rounded-lg border border-[#e5e7eb] px-2.5 py-1.5 text-[12.5px]"
        >
          <option value="send_now">Send now</option>
          <option value="scheduled">Scheduled</option>
        </select>
      ) : (
        <>
          <select
            disabled={!editable}
            value={step.parentStepId ?? ""}
            onChange={(e) => onChange({ parentStepId: e.target.value || null })}
            className="w-full rounded-lg border border-[#e5e7eb] px-2.5 py-1.5 text-[12.5px]"
          >
            <option value="">Parent step</option>
            {parentOptions.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <select
            disabled={!editable}
            value={step.followUpTiming}
            onChange={(e) => onChange({ followUpTiming: e.target.value as CampaignStep["followUpTiming"] })}
            className="w-full rounded-lg border border-[#e5e7eb] px-2.5 py-1.5 text-[12.5px]"
          >
            <option value="relative">Relative delay</option>
            <option value="absolute">Absolute time</option>
          </select>
          {step.followUpTiming === "relative" ? (
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                disabled={!editable}
                value={step.delayValue}
                onChange={(e) => onChange({ delayValue: Number(e.target.value) || 1 })}
                className="w-20 rounded-lg border border-[#e5e7eb] px-2 py-1.5 text-[12.5px]"
              />
              <select
                disabled={!editable}
                value={step.delayUnit}
                onChange={(e) => onChange({ delayUnit: e.target.value as CampaignStep["delayUnit"] })}
                className="flex-1 rounded-lg border border-[#e5e7eb] px-2 py-1.5 text-[12.5px]"
              >
                <option value="hours">Hours</option>
                <option value="days">Days</option>
              </select>
            </div>
          ) : (
            <input
              type="time"
              disabled={!editable}
              value={step.scheduledTime}
              onChange={(e) => onChange({ scheduledTime: e.target.value })}
              className="w-full rounded-lg border border-[#e5e7eb] px-2.5 py-1.5 text-[12.5px]"
            />
          )}
          <div className="space-y-1">
            {(Object.keys(FILTER_LABELS) as FollowUpFilter[]).map((filter) => {
              const openDisabled =
                filter === "not_opened" &&
                parent &&
                !CHANNEL_CAPABILITIES[parent.channelType].open &&
                !CHANNEL_CAPABILITIES[parent.channelType].read;
              return (
                <label key={filter} className={`flex items-center gap-2 text-[12px] ${openDisabled ? "text-[#9ca3af]" : ""}`}>
                  <input
                    type="checkbox"
                    disabled={!editable || Boolean(openDisabled)}
                    checked={step.filters.includes(filter)}
                    onChange={() => toggleFilter(filter)}
                  />
                  {FILTER_LABELS[filter]}
                </label>
              );
            })}
          </div>
        </>
      )}

      {step.kind === "primary" && (
        <input
          type="time"
          disabled={!editable}
          value={step.scheduledTime}
          onChange={(e) => onChange({ scheduledTime: e.target.value })}
          className="w-full rounded-lg border border-[#e5e7eb] px-2.5 py-1.5 text-[12.5px]"
        />
      )}

      <label className="flex items-center gap-2 text-[12.5px]">
        <input
          type="checkbox"
          disabled={!editable}
          checked={step.smartSending}
          onChange={(e) => onChange({ smartSending: e.target.checked })}
        />
        Smart Sending (skip users messaged in last 16h)
      </label>
      {step.channelType === "Telegram Bot" && (
        <label className="flex items-center gap-2 text-[12.5px]">
          <input
            type="checkbox"
            disabled={!editable}
            checked={step.paidBroadcast}
            onChange={(e) => onChange({ paidBroadcast: e.target.checked })}
          />
          High-speed broadcast
        </label>
      )}
      <p className="text-[11px] text-[#9ca3af]">Campaign timezone {campaign.scheduledTime} · org time</p>
    </div>
  );
}
