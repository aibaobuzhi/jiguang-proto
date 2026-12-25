"use client";

import React from "react";
import { Mail, MessageCircle, Smartphone, Bell } from "lucide-react";
import { ChannelType } from "@/lib/engagelab-types";
import { TelegramIcon } from "@/components/status-badge";

export function ChannelIcon({
  type,
  className = "h-4 w-4",
}: {
  type: ChannelType | string;
  className?: string;
}) {
  if (type === "Email") return <Mail className={`${className} text-[#5e6bfa]`} />;
  if (type === "SMS") return <Smartphone className={`${className} text-[#0ea5e9]`} />;
  if (type === "WhatsApp") return <MessageCircle className={`${className} text-[#22c55e]`} />;
  if (type === "App Push" || type === "Web Push") return <Bell className={`${className} text-[#f59e0b]`} />;
  return <TelegramIcon className={className} />;
}

export function CampaignKindBadge({ kind }: { kind?: string }) {
  if (kind === "omnichannel") {
    return (
      <span className="rounded bg-[#eef0ff] px-1.5 py-0.5 text-[10.5px] font-medium text-[#4c58e8]">
        Omnichannel
      </span>
    );
  }
  return (
    <span className="rounded bg-[#f3f4f6] px-1.5 py-0.5 text-[10.5px] font-medium text-[#6b7280]">
      Single-channel
    </span>
  );
}
