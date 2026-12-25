export type CampaignStatus =
  | "completed"
  | "stopped"
  | "draft"
  | "scheduled"
  | "sending"
  | "in_progress"
  | "paused"
  | "failed"
  | "needs_attention";

export type CampaignKind = "single" | "omnichannel";

export type ChannelType =
  | "Telegram Bot"
  | "Email"
  | "SMS"
  | "WhatsApp"
  | "App Push"
  | "Web Push";

export type ScheduleMode = "send_now" | "scheduled" | "recurring";

export type RecurringFrequency = "Daily" | "Weekly" | "Monthly";

export type AudienceMode = "followers" | "segments";

export type SegmentLogic = "or" | "and";

export type MessageType = "marketing" | "notification";

export type StepKind = "primary" | "follow_up";

export type StepStatus =
  | "not_started"
  | "preparing"
  | "queued"
  | "sending"
  | "completed"
  | "skipped"
  | "paused"
  | "failed"
  | "stopped";

export type FollowUpTiming = "relative" | "absolute";

export type FollowUpDelayUnit = "hours" | "days";

export type FollowUpAnchor = "start" | "complete";

export type FollowUpFilter =
  | "none"
  | "sent_success"
  | "sent_failed_or_unreachable"
  | "not_clicked"
  | "clicked"
  | "not_replied"
  | "not_opened"
  | "not_converted";

export type AbTestType = "content" | "send_time";

export type WinnerMetric = "click_rate" | "conversion_rate" | "open_rate";

export interface LinkButton {
  id: string;
  label: string;
  url: string;
}

export interface AbVariation {
  id: string;
  label: string;
  messageHtml: string;
  emailSubject?: string;
  sendTime?: string;
  sent?: number;
  clicked?: number;
  converted?: number;
  opened?: number;
}

export interface AbTestConfig {
  enabled: boolean;
  type: AbTestType;
  variations: AbVariation[];
  testTrafficPercent: number;
  winnerMetric: WinnerMetric;
  evaluationWindowHours: number;
  winnerVariationId?: string | null;
}

export interface CampaignPath {
  id: string;
  name: string;
  audienceMode: AudienceMode;
  includeSegmentIds: string[];
  excludeSegmentIds: string[];
  segmentLogic: SegmentLogic;
}

export interface CampaignStep {
  id: string;
  pathId: string;
  kind: StepKind;
  name: string;
  channelType: ChannelType;
  channelId: string | null;
  dayOffset: number;
  messageHtml: string;
  emailSubject: string;
  emailPreview: string;
  smsBody: string;
  whatsappTemplate: string;
  pushTitle: string;
  mediaUrl: string;
  linkButtons: LinkButton[];
  showLinkPreview: boolean;
  sendSilently: boolean;
  protectContent: boolean;
  addUtmParameters: boolean;
  scheduleMode: ScheduleMode;
  scheduledDate: string;
  scheduledTime: string;
  parentStepId: string | null;
  followUpTiming: FollowUpTiming;
  delayValue: number;
  delayUnit: FollowUpDelayUnit;
  delayAnchor: FollowUpAnchor;
  filters: FollowUpFilter[];
  smartSending: boolean;
  paidBroadcast: boolean;
  abTest: AbTestConfig;
  status: StepStatus;
  plannedCount: number;
  sentCount: number | null;
  clickedCount: number | null;
  convertedCount: number | null;
  cost: string | null;
}

export interface CampaignRun {
  runNumber: number;
  status: "Completed" | "Stopped" | "Running" | "Scheduled" | "Failed" | "Skipped";
  startedAt: string;
  endedAt: string;
  planned: number;
  sent: number;
  delivered: number | null;
  failed: number;
  skipped: number;
  cost: string;
  stepId?: string;
  stepName?: string;
  channelType?: ChannelType;
}

export interface ActivityLogEntry {
  id: string;
  time: string;
  action: string;
  operator: string;
  details: string[];
}

export interface DropOffReason {
  label: string;
  count: number;
  percentage: number;
  description: string;
  subLabel?: string;
  subCount?: number;
  color: string;
}

export interface Campaign {
  id: string;
  code: string;
  name: string;
  description: string;
  tags: string[];
  status: CampaignStatus;
  kind?: CampaignKind;
  messageType?: MessageType;
  segmentLogic?: SegmentLogic;
  stoppedPercent?: number;
  attentionReason?: string;
  channelType: string;
  channelId: string | null;
  audienceMode: AudienceMode;
  includeSegmentIds: string[];
  excludeSegmentIds: string[];
  holdoutEnabled: boolean;
  holdoutPercent: number;
  messageHtml: string;
  mediaUrl: string;
  linkButtons: LinkButton[];
  showLinkPreview: boolean;
  sendSilently: boolean;
  protectContent: boolean;
  addUtmParameters: boolean;
  contentVersion: number;
  scheduleMode: ScheduleMode;
  scheduledDate: string;
  scheduledTime: string;
  timezoneMode: "org" | "user";
  recurringFrequency: RecurringFrequency;
  recurringWeekdays: string[];
  recurringEndCondition: "Never" | "On date" | "After N runs";
  paidBroadcast: boolean;
  trackConversions: boolean;
  conversionEvent: string;
  attributionWindowDays: number;
  revenueAttribute: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  plannedCount: number;
  sentCount: number | null;
  deliveredCount: number | null;
  clickedCount: number | null;
  repliedCount: number;
  blockedCount: number;
  unsubscribedCount: number;
  convertedCount: number | null;
  conversionRate: number | null;
  conversionRevenue: number;
  cost: string | null;
  testSentAt?: string;
  runs: CampaignRun[];
  activityLog: ActivityLogEntry[];
  dropOffPlannedToSent: DropOffReason[];
  startDate?: string;
  dayCount?: number;
  paths?: CampaignPath[];
  steps?: CampaignStep[];
  holdoutConvertedCount?: number | null;
  holdoutCount?: number | null;
  incrementalConversions?: number | null;
  significanceP?: number | null;
}

export interface IntegrationChannel {
  id: string;
  name: string;
  botUsername: string;
  channelType: ChannelType;
  health: "Healthy" | "Degraded" | "Disconnected";
  reachable: number;
  ratePerSec: number;
  highSpeedConditionsMet: number;
  highSpeedTier: "Free" | "Paid";
  activeCampaigns: number;
  usedBy: number;
  avatarColor: string;
  avatarLetter: string;
  webhookUrl: string;
  createdAt: string;
  starsBalance?: number | null;
  followersTotal?: number;
  followers7d?: number;
  unsubscribed?: number;
  blocked?: number;
  unitPrice?: string;
  usedByProducts?: string[];
  unsubscribeEnabled?: boolean;
  unsubscribeReply?: string;
  testRecipients?: string[];
  monthlyActiveConfirmed?: boolean;
  paidBroadcastEnabled?: boolean;
}

export interface AudienceSegment {
  id: string;
  name: string;
  count: number;
  description: string;
}

export interface ToastItem {
  id: string;
  message: string;
  variant?: "default" | "success" | "error";
}

export interface EngageLabState {
  project: string;
  orgTimezone: string;
  campaigns: Campaign[];
  channels: IntegrationChannel[];
  segments: AudienceSegment[];
  dismissedAttentionIds: string[];
}

export interface ChannelFunnelRow {
  channelType: ChannelType;
  channelId: string | null;
  channelName: string;
  hasIdentity: number;
  eligible: number;
  planned: number;
  noIdentity: number;
  notFollowing: number;
  blocked: number;
  unsubscribed: number;
  estimatedCost: string;
  estimatedDurationSec: number;
}

export interface OmniEstimate {
  targetUsers: number;
  reachableDeduped: number;
  unreachableAll: number;
  holdoutUsers: number;
  plannedRecipients: number;
  sampled: boolean;
  channels: ChannelFunnelRow[];
}
