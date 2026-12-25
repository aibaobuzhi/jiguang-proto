"use client";

import React from "react";
import { CampaignStatus } from "@/lib/engagelab-types";

export function TelegramIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#2AABEE" />
      <path
        d="M16.9 7.6L15.1 16.2C15 16.8 14.6 17 14.1 16.7L11.3 14.6L9.9 15.9C9.8 16.1 9.6 16.2 9.3 16.2L9.5 13.3L14.8 8.5C15 8.3 14.7 8.2 14.4 8.4L7.9 12.5L5.1 11.6C4.5 11.4 4.5 11 5.2 10.7L16.1 6.5C16.6 6.3 17.1 6.6 16.9 7.6Z"
        fill="white"
      />
    </svg>
  );
}

export function TelegramPlaneIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none" aria-hidden="true">
      <path
        d="M17.8 3.2L15.2 16.1C15 17 14.5 17.2 13.7 16.8L9.6 13.8L7.6 15.7C7.4 15.9 7.2 16.1 6.8 16.1L7.1 11.9L14.7 5.1C15 4.8 14.6 4.6 14.2 4.9L4.8 10.8L0.8 9.6C0 9.3 0 8.8 1 8.4L16.7 2.3C17.4 2 18 2.4 17.8 3.2Z"
        fill="#2AABEE"
      />
    </svg>
  );
}

export function CampaignStatusBadge({
  status,
  stoppedPercent,
}: {
  status: CampaignStatus;
  stoppedPercent?: number;
}) {
  if (status === "completed") {
    return (
      <div className="inline-flex items-center gap-1.5 text-[13px] text-[#111827]">
        <span className="h-2 w-2 rounded-full bg-[#16a34a] shrink-0" />
        <span>Completed</span>
      </div>
    );
  }
  if (status === "stopped") {
    return (
      <div className="flex flex-col">
        <div className="inline-flex items-center gap-1.5 text-[13px] text-[#111827]">
          <span className="h-2 w-2 rounded-full bg-[#9ca3af] shrink-0" />
          <span>Stopped</span>
        </div>
        {typeof stoppedPercent === "number" && (
          <span className="text-[11px] text-[#6b7280] pl-3.5 leading-tight mt-0.5">
            {stoppedPercent}% sent
          </span>
        )}
      </div>
    );
  }
  if (status === "draft") {
    return (
      <div className="inline-flex items-center gap-1.5 text-[13px] text-[#374151]">
        <span className="h-2 w-2 rounded-full border border-[#9ca3af] bg-white shrink-0" />
        <span>Draft</span>
      </div>
    );
  }
  if (status === "scheduled") {
    return (
      <div className="inline-flex items-center gap-1.5 text-[13px] text-[#111827]">
        <span className="h-2 w-2 rounded-full bg-[#5e6bfa] shrink-0" />
        <span>Scheduled</span>
      </div>
    );
  }
  if (status === "in_progress") {
    return (
      <div className="inline-flex items-center gap-1.5 text-[13px] text-[#111827]">
        <span className="h-2 w-2 rounded-full bg-[#2563eb] animate-pulse shrink-0" />
        <span>In progress</span>
      </div>
    );
  }
  if (status === "sending") {
    return (
      <div className="inline-flex items-center gap-1.5 text-[13px] text-[#111827]">
        <span className="h-2 w-2 rounded-full bg-[#5e6bfa] animate-pulse shrink-0" />
        <span>Sending</span>
      </div>
    );
  }
  if (status === "paused") {
    return (
      <div className="inline-flex items-center gap-1.5 text-[13px] text-[#b45309]">
        <span className="h-2 w-2 rounded-full bg-[#f59e0b] shrink-0" />
        <span>Paused</span>
      </div>
    );
  }
  if (status === "failed") {
    return (
      <div className="inline-flex items-center gap-1.5 text-[13px] text-[#b91c1c]">
        <span className="h-2 w-2 rounded-full bg-[#ef4444] shrink-0" />
        <span>Failed</span>
      </div>
    );
  }
  return (
    <div className="inline-flex items-center gap-1.5 text-[13px] text-[#b45309]">
      <span className="h-2 w-2 rounded-full bg-[#f59e0b] shrink-0" />
      <span>Needs attention</span>
    </div>
  );
}
