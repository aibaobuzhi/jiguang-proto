"use client";

import React from "react";
import { ChevronLeft, MoreVertical, Smile, Paperclip, Mic, ArrowUpRight } from "lucide-react";
import { LinkButton } from "@/lib/engagelab-types";
import { MESSAGE_VARIABLES } from "@/lib/engagelab-seed";

interface TelegramPreviewProps {
  botName: string;
  avatarLetter?: string;
  avatarColor?: string;
  messageHtml: string;
  mediaUrl?: string;
  linkButtons?: LinkButton[];
  timestamp?: string;
  showMic?: boolean;
}

function renderMessagePreview(raw: string): React.ReactNode {
  if (!raw.trim()) {
    return <span className="text-[#9ca3af] italic">Your message preview will appear here...</span>;
  }
  let text = raw;
  for (const v of MESSAGE_VARIABLES) {
    text = text.replaceAll(`{{${v.key}}}`, v.sample);
  }
  // Safe lightweight HTML rendering for B/I/U/S/code tags
  const lines = text.split("\n");
  return lines.map((line, idx) => {
    const html = line
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/&lt;b&gt;(.*?)&lt;\/b&gt;/gi, "<strong>$1</strong>")
      .replace(/&lt;i&gt;(.*?)&lt;\/i&gt;/gi, "<em>$1</em>")
      .replace(/&lt;u&gt;(.*?)&lt;\/u&gt;/gi, "<u>$1</u>")
      .replace(/&lt;s&gt;(.*?)&lt;\/s&gt;/gi, "<s>$1</s>")
      .replace(/&lt;code&gt;(.*?)&lt;\/code&gt;/gi, '<code class="bg-gray-100 px-1 rounded text-[11px] font-mono">$1</code>')
      .replace(
        /&lt;a href=(?:&quot;|")(.*?)(?:&quot;|")&gt;(.*?)&lt;\/a&gt;/gi,
        '<span class="text-[#2aabee] underline">$2</span>'
      );

    return (
      <div
        key={idx}
        className="min-h-[16px] break-words"
        dangerouslySetInnerHTML={{ __html: html || "&nbsp;" }}
      />
    );
  });
}

export function TelegramPreview({
  botName,
  avatarLetter = "E",
  avatarColor = "#22c55e",
  messageHtml,
  mediaUrl,
  linkButtons = [],
  timestamp = "18:49",
  showMic = false,
}: TelegramPreviewProps) {
  return (
    <div className="w-full max-w-[260px] rounded-xl border border-[#e5e7eb] bg-white overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
      {/* Telegram Header */}
      <div className="flex items-center justify-between px-2.5 py-2 bg-white border-b border-[#f3f4f6]">
        <div className="flex items-center gap-2 min-w-0">
          <ChevronLeft className="h-4 w-4 text-[#6b7280] shrink-0" />
          <div
            className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold text-white shrink-0"
            style={{ backgroundColor: avatarColor }}
          >
            {avatarLetter}
          </div>
          <div className="min-w-0 leading-tight">
            <div className="text-[12px] font-semibold text-[#111827] truncate">
              {botName || "Telegram Bot"}
            </div>
            <div className="text-[10px] text-[#6b7280]">bot</div>
          </div>
        </div>
        <MoreVertical className="h-3.5 w-3.5 text-[#9ca3af] shrink-0" />
      </div>

      {/* Chat Body */}
      <div className="tg-wallpaper px-2.5 py-3 min-h-[165px] flex flex-col justify-between">
        <div className="flex justify-center mb-2.5">
          <span className="rounded-full bg-[#8ba17e]/75 px-2.5 py-0.5 text-[10px] font-medium text-white">
            Today
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="rounded-xl rounded-tl-sm bg-white px-3 py-2 shadow-sm text-[12px] leading-[1.45] text-[#111827]">
            {mediaUrl && mediaUrl.trim().length > 0 && (
              <div className="mb-2 overflow-hidden rounded-lg bg-[#f3f4f6] border border-[#e5e7eb]">
                <div className="px-2 py-3 text-center text-[11px] text-[#6b7280] truncate">
                  Media attachment: {mediaUrl}
                </div>
              </div>
            )}
            <div>{renderMessagePreview(messageHtml)}</div>
            <div className="mt-1 text-right text-[10px] text-[#9ca3af]">{timestamp}</div>
          </div>

          {linkButtons
            .filter((b) => b.label.trim() || b.url.trim())
            .map((btn) => (
              <div
                key={btn.id}
                className="relative flex items-center justify-center rounded-lg bg-[#8ba17e]/80 px-3 py-1.5 text-[12px] font-medium text-white shadow-xs"
              >
                <span className="truncate">{btn.label || "Link button"}</span>
                <ArrowUpRight className="h-3 w-3 absolute right-2 top-1.5 opacity-85" />
              </div>
            ))}
        </div>
      </div>

      {/* Message input footer */}
      <div className="flex items-center justify-between px-2.5 py-2 bg-white border-t border-[#f3f4f6] text-[#9ca3af]">
        <div className="flex items-center gap-1.5 text-[11.5px]">
          <Smile className="h-3.5 w-3.5" />
          <span>Message</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Paperclip className="h-3.5 w-3.5" />
          {showMic && <Mic className="h-3.5 w-3.5" />}
        </div>
      </div>
    </div>
  );
}
