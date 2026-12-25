"use client";

import React from "react";
import { CampaignStep } from "@/lib/engagelab-types";
import { smsSegments } from "@/lib/engagelab-omni";
import { TelegramPreview } from "@/components/telegram-preview";

export function ChannelPreview({
  step,
  accountName,
}: {
  step: CampaignStep;
  accountName: string;
}) {
  if (step.channelType === "Email") {
    return (
      <div className="w-full max-w-[280px] rounded-xl border border-[#e5e7eb] bg-white overflow-hidden">
        <div className="px-3 py-2 border-b border-[#f3f4f6] text-[11px] text-[#6b7280]">Inbox · {accountName}</div>
        <div className="px-3 py-3 space-y-1.5">
          <div className="text-[13px] font-semibold text-[#111827]">{step.emailSubject || "Subject line"}</div>
          <div className="text-[11.5px] text-[#9ca3af]">{step.emailPreview || "Preview text"}</div>
          <div className="mt-2 rounded-lg bg-[#f9fafb] p-2.5 text-[12px] leading-[1.45] text-[#374151] whitespace-pre-wrap">
            {step.messageHtml || "Email body preview"}
          </div>
        </div>
      </div>
    );
  }

  if (step.channelType === "SMS") {
    const stats = smsSegments(step.smsBody || step.messageHtml);
    return (
      <div className="w-full max-w-[260px] rounded-xl border border-[#e5e7eb] bg-[#f8fafc] p-3">
        <div className="text-[11px] text-[#6b7280] mb-2">{accountName}</div>
        <div className="rounded-2xl bg-[#e0f2fe] px-3 py-2 text-[12.5px] text-[#0f172a] whitespace-pre-wrap">
          {step.smsBody || step.messageHtml || "SMS preview"}
        </div>
        <div className="mt-2 text-[11px] text-[#6b7280]">
          {stats.encoding} · {stats.chars} chars · {stats.segments} segment{stats.segments === 1 ? "" : "s"}
        </div>
      </div>
    );
  }

  if (step.channelType === "WhatsApp") {
    return (
      <div className="w-full max-w-[260px] rounded-xl border border-[#e5e7eb] bg-[#ece5dd] p-3">
        <div className="text-[11px] text-[#3f4a3c] mb-2">{accountName}</div>
        <div className="rounded-lg bg-white px-3 py-2 shadow-sm">
          <div className="text-[11px] font-medium text-[#128c7e] mb-1">
            Template · {step.whatsappTemplate || "Select a template"}
          </div>
          <div className="text-[12.5px] text-[#111827] whitespace-pre-wrap">
            {step.messageHtml || "Approved template body"}
          </div>
        </div>
      </div>
    );
  }

  if (step.channelType === "App Push" || step.channelType === "Web Push") {
    return (
      <div className="w-full max-w-[260px] rounded-xl border border-[#e5e7eb] bg-white p-3">
        <div className="text-[12px] font-semibold text-[#111827]">{step.pushTitle || "Push title"}</div>
        <div className="mt-1 text-[12px] text-[#4b5563]">{step.messageHtml || "Push body"}</div>
      </div>
    );
  }

  return (
    <TelegramPreview
      botName={accountName}
      messageHtml={step.messageHtml}
      mediaUrl={step.mediaUrl}
      linkButtons={step.linkButtons}
    />
  );
}
