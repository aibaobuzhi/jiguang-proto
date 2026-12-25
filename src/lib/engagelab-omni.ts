import {
  AbTestConfig,
  Campaign,
  CampaignKind,
  CampaignPath,
  CampaignStep,
  ChannelType,
  FollowUpFilter,
  IntegrationChannel,
  OmniEstimate,
  ChannelFunnelRow,
  AudienceSegment,
} from "./engagelab-types";

export const LIT_CHANNELS: ChannelType[] = [
  "Telegram Bot",
  "Email",
  "SMS",
  "WhatsApp",
];

export const COMING_SOON_CHANNELS: ChannelType[] = ["App Push", "Web Push"];

export const CHANNEL_CAPABILITIES: Record<
  ChannelType,
  {
    delivered: boolean;
    impression: boolean;
    read: boolean;
    click: boolean;
    reply: boolean;
    open: boolean;
  }
> = {
  "Telegram Bot": {
    delivered: false,
    impression: false,
    read: false,
    click: true,
    reply: true,
    open: false,
  },
  Email: {
    delivered: true,
    impression: true,
    read: false,
    click: true,
    reply: false,
    open: true,
  },
  SMS: {
    delivered: true,
    impression: false,
    read: false,
    click: true,
    reply: false,
    open: false,
  },
  WhatsApp: {
    delivered: true,
    impression: false,
    read: true,
    click: true,
    reply: true,
    open: false,
  },
  "App Push": {
    delivered: true,
    impression: true,
    read: false,
    click: true,
    reply: false,
    open: false,
  },
  "Web Push": {
    delivered: true,
    impression: true,
    read: false,
    click: true,
    reply: false,
    open: false,
  },
};

export const FILTER_LABELS: Record<FollowUpFilter, string> = {
  none: "No extra filter",
  sent_success: "Parent sent successfully",
  sent_failed_or_unreachable: "Failed or no parent-channel identity",
  not_clicked: "Did not click",
  clicked: "Clicked",
  not_replied: "Did not reply",
  not_opened: "Did not open / read",
  not_converted: "Not converted",
};

export function defaultAbTest(): AbTestConfig {
  return {
    enabled: false,
    type: "content",
    variations: [
      { id: "var-a", label: "A", messageHtml: "", emailSubject: "" },
      { id: "var-b", label: "B", messageHtml: "", emailSubject: "" },
    ],
    testTrafficPercent: 20,
    winnerMetric: "click_rate",
    evaluationWindowHours: 4,
    winnerVariationId: null,
  };
}

export function isOmnichannel(campaign: Campaign): boolean {
  return campaign.kind === "omnichannel";
}

export function campaignKind(campaign: Campaign): CampaignKind {
  return campaign.kind === "omnichannel" ? "omnichannel" : "single";
}

export function campaignEditHref(campaign: Campaign): string {
  return isOmnichannel(campaign)
    ? `/campaign/${campaign.id}/omni`
    : `/campaign/${campaign.id}/edit`;
}

export function campaignSteps(campaign: Campaign): CampaignStep[] {
  return campaign.steps ?? [];
}

export function campaignPaths(campaign: Campaign): CampaignPath[] {
  return campaign.paths ?? [];
}

export function uniqueChannelTypes(campaign: Campaign): ChannelType[] {
  if (!isOmnichannel(campaign)) {
    return [campaign.channelType as ChannelType];
  }
  const set = new Set<ChannelType>();
  for (const step of campaignSteps(campaign)) {
    set.add(step.channelType);
  }
  return Array.from(set);
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function stepDate(campaign: Campaign, step: CampaignStep): string {
  const start = campaign.startDate || campaign.scheduledDate || campaign.createdAt.slice(0, 10);
  return addDays(start, step.dayOffset);
}

export function defaultPath(id = "path-1"): CampaignPath {
  return {
    id,
    name: "Path 1",
    audienceMode: "segments",
    includeSegmentIds: ["seg-holiday"],
    excludeSegmentIds: [],
    segmentLogic: "or",
  };
}

export function emptyStep(partial: Partial<CampaignStep> & Pick<CampaignStep, "id" | "pathId">): CampaignStep {
  return {
    kind: "primary",
    name: "Primary message",
    channelType: "Telegram Bot",
    channelId: null,
    dayOffset: 0,
    messageHtml: "",
    emailSubject: "",
    emailPreview: "",
    smsBody: "",
    whatsappTemplate: "",
    pushTitle: "",
    mediaUrl: "",
    linkButtons: [],
    showLinkPreview: true,
    sendSilently: false,
    protectContent: false,
    addUtmParameters: true,
    scheduleMode: "scheduled",
    scheduledDate: "2026-12-25",
    scheduledTime: "10:00",
    parentStepId: null,
    followUpTiming: "relative",
    delayValue: 24,
    delayUnit: "hours",
    delayAnchor: "complete",
    filters: [],
    smartSending: false,
    paidBroadcast: false,
    abTest: defaultAbTest(),
    status: "not_started",
    plannedCount: 0,
    sentCount: null,
    clickedCount: null,
    convertedCount: null,
    cost: null,
    ...partial,
  };
}

export function createDefaultOmniStructure(channelId: string | null): {
  paths: CampaignPath[];
  steps: CampaignStep[];
} {
  const path = defaultPath();
  const step = emptyStep({
    id: "step-1",
    pathId: path.id,
    name: "Telegram primary",
    channelId,
    channelType: "Telegram Bot",
    messageHtml: "Hi {{telegram_first_name}}, our holiday offer is live.",
    linkButtons: [{ id: "btn-new-1", label: "Shop now", url: "https://engagelab.com/promo" }],
  });
  return { paths: [path], steps: [step] };
}

export function contentReady(step: CampaignStep): "empty" | "warning" | "ready" {
  if (step.abTest.enabled && step.abTest.type === "content") {
    const incomplete = step.abTest.variations.some((v) => !v.messageHtml.trim());
    if (incomplete) return "empty";
  }
  if (step.abTest.enabled && step.abTest.type === "send_time") {
    const incomplete = step.abTest.variations.some((v) => !v.sendTime);
    if (incomplete) return "empty";
  }
  if (step.channelType === "Email") {
    if (!step.emailSubject.trim() || !step.messageHtml.trim()) return "empty";
    return "ready";
  }
  if (step.channelType === "SMS") {
    if (!step.smsBody.trim()) return "empty";
    return step.smsBody.length > 160 ? "warning" : "ready";
  }
  if (step.channelType === "WhatsApp") {
    if (!step.whatsappTemplate.trim()) return "empty";
    return "ready";
  }
  if (step.channelType === "App Push" || step.channelType === "Web Push") {
    if (!step.pushTitle.trim() || !step.messageHtml.trim()) return "empty";
    return "ready";
  }
  if (!step.messageHtml.trim()) return "empty";
  return "ready";
}

export function smsSegments(body: string): { encoding: "GSM-7" | "UCS-2"; chars: number; segments: number } {
  const chars = body.length;
  const gsm = /^[\x00-\x7F]*$/.test(body);
  if (gsm) {
    const segments = chars === 0 ? 0 : chars <= 160 ? 1 : Math.ceil(chars / 153);
    return { encoding: "GSM-7", chars, segments };
  }
  const segments = chars === 0 ? 0 : chars <= 70 ? 1 : Math.ceil(chars / 67);
  return { encoding: "UCS-2", chars, segments };
}

export function stepReviewIssues(campaign: Campaign, step: CampaignStep): string[] {
  const issues: string[] = [];
  if (!step.channelId) issues.push("Select a sending account for this step.");
  if (contentReady(step) === "empty") issues.push("Message content is incomplete.");
  if (step.kind === "follow_up") {
    if (!step.parentStepId) issues.push("Follow-up step is missing a parent step.");
    const parent = campaignSteps(campaign).find((s) => s.id === step.parentStepId);
    if (step.parentStepId && !parent) issues.push("Parent step was deleted.");
    if (parent && step.followUpTiming === "absolute") {
      const parentStamp = `${stepDate(campaign, parent)} ${parent.scheduledTime}`;
      const childStamp = `${stepDate(campaign, step)} ${step.scheduledTime}`;
      if (childStamp <= parentStamp) {
        issues.push("Absolute follow-up time must be at least 1 hour after the parent step.");
      }
    }
    if (step.filters.includes("not_clicked") && parent) {
      const hasLink =
        parent.linkButtons.some((b) => b.url.trim()) || /https?:\/\//.test(parent.messageHtml + parent.smsBody);
      if (!hasLink) issues.push("Did-not-click filter requires a trackable link on the parent step.");
    }
    if (step.filters.includes("not_converted") && !campaign.trackConversions) {
      issues.push("Not-converted filter requires a campaign conversion goal.");
    }
    if (step.filters.includes("not_opened") && parent && !CHANNEL_CAPABILITIES[parent.channelType].open && !CHANNEL_CAPABILITIES[parent.channelType].read) {
      issues.push("Open/read filter is not supported on the parent channel.");
    }
  }
  return issues;
}

function audienceSize(
  path: CampaignPath | Campaign,
  channels: IntegrationChannel[],
  segments: AudienceSegment[],
  fallbackChannelId: string | null
): { members: number; excluded: number } {
  if (path.audienceMode === "followers") {
    const ids = new Set<string>();
    if ("channelId" in path && path.channelId) ids.add(path.channelId);
    if (fallbackChannelId) ids.add(fallbackChannelId);
    if ("steps" in path) {
      for (const step of path.steps ?? []) {
        if (step.channelId) ids.add(step.channelId);
      }
    }
    const members = Array.from(ids).reduce((sum, id) => {
      return sum + (channels.find((c) => c.id === id)?.reachable ?? 0);
    }, 0);
    return { members: members || (channels[0]?.reachable ?? 0), excluded: 0 };
  }
  const members = path.includeSegmentIds.reduce((sum, id) => {
    return sum + (segments.find((s) => s.id === id)?.count ?? 0);
  }, 0);
  const excluded = Math.min(
    members,
    path.excludeSegmentIds.reduce((sum, id) => {
      return sum + (segments.find((s) => s.id === id)?.count ?? 0);
    }, 0)
  );
  return { members, excluded };
}

function channelLoss(channelType: ChannelType, target: number) {
  const rates: Record<ChannelType, { noId: number; notFollow: number; blocked: number; unsub: number }> = {
    "Telegram Bot": { noId: 0.08, notFollow: 0.06, blocked: 0.015, unsub: 0.02 },
    Email: { noId: 0.12, notFollow: 0.03, blocked: 0.01, unsub: 0.04 },
    SMS: { noId: 0.1, notFollow: 0.02, blocked: 0.008, unsub: 0.03 },
    WhatsApp: { noId: 0.18, notFollow: 0.05, blocked: 0.012, unsub: 0.025 },
    "App Push": { noId: 0.22, notFollow: 0.04, blocked: 0.01, unsub: 0.02 },
    "Web Push": { noId: 0.28, notFollow: 0.05, blocked: 0.01, unsub: 0.02 },
  };
  const r = rates[channelType];
  const noIdentity = Math.floor(target * r.noId);
  const notFollowing = Math.floor(target * r.notFollow);
  const blocked = Math.floor(target * r.blocked);
  const unsubscribed = Math.floor(target * r.unsub);
  const eligible = Math.max(0, target - noIdentity - notFollowing - blocked - unsubscribed);
  return { noIdentity, notFollowing, blocked, unsubscribed, eligible };
}

function unitCost(channelType: ChannelType, planned: number): string {
  if (channelType === "Telegram Bot") return "$0.00";
  if (channelType === "Email") return `$${(planned * 0.0008).toFixed(2)}`;
  if (channelType === "SMS") return `$${(planned * 0.045).toFixed(2)}`;
  if (channelType === "WhatsApp") return `$${(planned * 0.035).toFixed(2)}`;
  return "$0.00";
}

export function computeOmniEstimate(
  campaign: Campaign,
  channels: IntegrationChannel[],
  segments: AudienceSegment[],
  pathId?: string | null
): OmniEstimate {
  const paths = campaignPaths(campaign);
  const selectedPaths = pathId ? paths.filter((p) => p.id === pathId) : paths;
  const steps = campaignSteps(campaign).filter((s) =>
    selectedPaths.some((p) => p.id === s.pathId)
  );

  let targetUsers = 0;
  for (const path of selectedPaths.length > 0 ? selectedPaths : [defaultPath()]) {
    const { members, excluded } = audienceSize(path, channels, segments, campaign.channelId);
    targetUsers += Math.max(0, members - excluded);
  }
  if (selectedPaths.length === 0) {
    const { members, excluded } = audienceSize(campaign, channels, segments, campaign.channelId);
    targetUsers = Math.max(0, members - excluded);
  }

  const usedTypes = Array.from(new Set(steps.map((s) => s.channelType)));
  const types = usedTypes.length > 0 ? usedTypes : (["Telegram Bot"] as ChannelType[]);

  const rows: ChannelFunnelRow[] = types.map((channelType) => {
    const step = steps.find((s) => s.channelType === channelType);
    const channel = channels.find((c) => c.id === step?.channelId) ?? channels.find((c) => c.channelType === channelType);
    const loss = channelLoss(channelType, targetUsers);
    const holdout = campaign.holdoutEnabled
      ? Math.floor((loss.eligible * campaign.holdoutPercent) / 100)
      : 0;
    const planned = Math.max(0, loss.eligible - holdout);
    const rate = channel?.ratePerSec ?? 30;
    return {
      channelType,
      channelId: channel?.id ?? null,
      channelName: channel?.name ?? channelType,
      hasIdentity: Math.max(0, targetUsers - loss.noIdentity),
      eligible: loss.eligible,
      planned,
      noIdentity: loss.noIdentity,
      notFollowing: loss.notFollowing,
      blocked: loss.blocked,
      unsubscribed: loss.unsubscribed,
      estimatedCost: unitCost(channelType, planned),
      estimatedDurationSec: planned === 0 ? 0 : Math.max(1, Math.ceil(planned / rate)),
    };
  });

  const bestEligible = rows.reduce((max, row) => Math.max(max, row.eligible), 0);
  const overlapBoost = Math.min(targetUsers, Math.floor(bestEligible * 1.08));
  const reachableDeduped = Math.min(targetUsers, Math.max(bestEligible, overlapBoost));
  const unreachableAll = Math.max(0, targetUsers - reachableDeduped);
  const holdoutUsers = campaign.holdoutEnabled
    ? Math.floor((reachableDeduped * campaign.holdoutPercent) / 100)
    : 0;
  const plannedRecipients = Math.max(0, reachableDeduped - holdoutUsers);

  return {
    targetUsers,
    reachableDeduped,
    unreachableAll,
    holdoutUsers,
    plannedRecipients,
    sampled: targetUsers > 20000,
    channels: rows,
  };
}

export function lifecycleValue(
  channelType: ChannelType | "mixed",
  stage: "delivered" | "impression" | "read",
  value: number | null
): string {
  if (channelType !== "mixed") {
    const cap = CHANNEL_CAPABILITIES[channelType];
    if (stage === "delivered" && !cap.delivered) return "Not supported";
    if (stage === "impression" && !cap.impression) return "Not supported";
    if (stage === "read" && !cap.read) return "Not supported";
  }
  if (value === null) return "—";
  return value.toLocaleString();
}
