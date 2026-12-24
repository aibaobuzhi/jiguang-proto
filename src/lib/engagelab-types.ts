export type CampaignStatus =
  | "completed"
  | "stopped"
  | "draft"
  | "scheduled"
  | "in_progress"
  | "needs_attention";

export type ScheduleMode = "send_now" | "scheduled" | "recurring";

export type RecurringFrequency = "Daily" | "Weekly" | "Monthly";

export type AudienceMode = "followers" | "segments";

export interface LinkButton {
  id: string;
  label: string;
  url: string;
}

export interface CampaignRun {
  runNumber: number;
  status: "Completed" | "Stopped" | "Running" | "Scheduled" | "Failed";
  startedAt: string;
  endedAt: string;
  planned: number;
  sent: number;
  delivered: number | null;
  failed: number;
  skipped: number;
  cost: string;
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
  code: string; // e.g., CP27107080
  name: string;
  description: string;
  tags: string[];
  status: CampaignStatus;
  stoppedPercent?: number; // e.g. 100 or 0 for Stopped badge subtitle
  attentionReason?: string; // e.g. "Draft: planned send time 12-22 21:00 has passed"
  channelType: string; // "Telegram Bot"
  channelId: string | null; // references IntegrationChannel.id
  audienceMode: AudienceMode;
  includeSegmentIds: string[];
  excludeSegmentIds: string[];
  holdoutEnabled: boolean;
  holdoutPercent: number;
  // Content
  messageHtml: string;
  mediaUrl: string;
  linkButtons: LinkButton[];
  showLinkPreview: boolean;
  sendSilently: boolean;
  protectContent: boolean;
  addUtmParameters: boolean;
  contentVersion: number;
  // Schedule & conversion
  scheduleMode: ScheduleMode;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string; // HH:mm
  timezoneMode: "org" | "user";
  recurringFrequency: RecurringFrequency;
  recurringWeekdays: string[]; // ["Tu"]
  recurringEndCondition: "Never" | "On date" | "After N runs";
  paidBroadcast: boolean;
  trackConversions: boolean;
  conversionEvent: string;
  attributionWindowDays: number;
  revenueAttribute: string;
  // Metrics & metadata
  createdBy: string;
  createdAt: string; // YYYY-MM-DD HH:mm
  updatedAt: string; // YYYY-MM-DD HH:mm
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
}

export interface IntegrationChannel {
  id: string;
  name: string;
  botUsername: string;
  channelType: "Telegram Bot";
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
