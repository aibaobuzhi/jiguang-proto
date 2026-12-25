"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { X, Send, GitFork } from "lucide-react";
import { useEngageLabStore } from "@/lib/engagelab-store";

interface CreateCampaignDrawerProps {
  open: boolean;
  onClose: () => void;
  defaultDate?: string;
}

function defaultCampaignName(): string {
  const now = new Date();
  const formatted = now.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  return `Campaign ${formatted}`.slice(0, 64);
}

export function CreateCampaignDrawer({ open, onClose, defaultDate }: CreateCampaignDrawerProps) {
  if (!open) return null;
  return <CreateCampaignDrawerForm onClose={onClose} defaultDate={defaultDate} />;
}

function CreateCampaignDrawerForm({
  onClose,
  defaultDate,
}: {
  onClose: () => void;
  defaultDate?: string;
}) {
  const router = useRouter();
  const { createCampaign, updateCampaign } = useEngageLabStore();
  const [name, setName] = useState(() => defaultCampaignName());
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [kind, setKind] = useState<"single" | "omnichannel">("single");

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const val = tagInput.trim();
      if (val && tags.length < 10 && !tags.includes(val)) {
        setTags([...tags, val]);
      }
      setTagInput("");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const created = createCampaign({ name, description, tags, kind });
    if (defaultDate) {
      updateCampaign(created.id, {
        scheduleMode: "scheduled",
        scheduledDate: defaultDate,
        startDate: defaultDate,
      });
    }
    onClose();
    router.push(kind === "omnichannel" ? `/campaign/${created.id}/omni` : `/campaign/${created.id}/edit`);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[1px]">
      <div className="fixed inset-0" onClick={onClose} />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 flex h-full w-full max-w-[460px] flex-col bg-white shadow-2xl rounded-l-xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#f3f4f6]">
          <h2 className="text-[16px] font-semibold text-[#111827]">Create Campaign</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Name */}
          <div>
            <label className="block text-[13px] font-medium text-[#111827] mb-1.5">
              Name <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                maxLength={64}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter campaign name"
                className="w-full rounded-lg border border-[#e5e7eb] px-3 py-2 pr-14 text-[13px] text-[#111827] focus:border-[#5e6bfa] focus:outline-none focus:ring-2 focus:ring-[#5e6bfa]/15"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-[#9ca3af]">
                {name.length} / 64
              </span>
            </div>
          </div>

          {/* Campaign Type */}
          <div>
            <label className="block text-[13px] font-medium text-[#111827] mb-2">
              Campaign type <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setKind("single")}
                className={`relative rounded-xl p-3.5 text-left cursor-pointer ${
                  kind === "single"
                    ? "border-[1.5px] border-[#5e6bfa] bg-[#fafbff]"
                    : "border border-[#e5e7eb] bg-white"
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#eef0ff] text-[#5e6bfa]">
                    <Send className="h-3.5 w-3.5" />
                  </div>
                  <div
                    className={`flex h-4 w-4 items-center justify-center rounded-full bg-white ${
                      kind === "single" ? "border-[4.5px] border-[#5e6bfa]" : "border border-[#d1d5db]"
                    }`}
                  />
                </div>
                <div className="text-[13px] font-semibold text-[#111827]">Single-channel</div>
                <p className="mt-1 text-[11.5px] leading-[1.45] text-[#6b7280]">
                  Send <strong className="text-[#374151]">one channel</strong> with the 5-step wizard — now, scheduled or recurring
                </p>
              </button>

              <button
                type="button"
                onClick={() => setKind("omnichannel")}
                className={`relative rounded-xl p-3.5 text-left cursor-pointer ${
                  kind === "omnichannel"
                    ? "border-[1.5px] border-[#5e6bfa] bg-[#fafbff]"
                    : "border border-[#e5e7eb] bg-white"
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#eef0ff] text-[#5e6bfa]">
                    <GitFork className="h-3.5 w-3.5" />
                  </div>
                  <div
                    className={`flex h-4 w-4 items-center justify-center rounded-full bg-white ${
                      kind === "omnichannel" ? "border-[4.5px] border-[#5e6bfa]" : "border border-[#d1d5db]"
                    }`}
                  />
                </div>
                <div className="text-[13px] font-semibold text-[#111827]">Omnichannel / Follow-up</div>
                <p className="mt-1 text-[11.5px] leading-[1.45] text-[#6b7280]">
                  Orchestrate <strong className="text-[#4b5563]">paths, channels and follow-ups</strong> on a timeline canvas
                </p>
              </button>
            </div>

            {/* Fan-out visual diagram */}
            <div className="mt-3 rounded-xl bg-[#f7f8fc] border border-[#eef0f5] px-4 py-5 flex items-center justify-center">
              <svg viewBox="0 0 320 110" className="w-full max-w-[300px] h-[96px]" fill="none">
                <rect x="18" y="32" width="94" height="46" rx="10" fill="white" stroke="#e5e7eb" />
                <path d="M32 51l7-3-3 7-1.5-2.5L32 51z" fill="#5e6bfa" />
                <text x="45" y="54" fill="#111827" fontSize="11" fontWeight="600">Message</text>
                <rect x="32" y="62" width="52" height="4" rx="2" fill="#e5e7eb" />
                {[18, 37, 55, 73, 92].map((y, idx) => (
                  <g key={y}>
                    <path
                      d={`M112 55 C 165 55, 185 ${y}, 248 ${y}`}
                      stroke="#c7cdfd"
                      strokeWidth="1.25"
                    />
                    <circle
                      cx="260"
                      cy={y}
                      r="7"
                      fill="white"
                      stroke={idx === 1 ? "#22c55e" : idx === 2 ? "#f59e0b" : "#5e6bfa"}
                      strokeWidth="1.4"
                    />
                    <circle cx="266" cy={y + 4} r="3.5" fill="#5e6bfa" />
                  </g>
                ))}
              </svg>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-[13px] font-medium text-[#111827] mb-1.5">
              Description <span className="text-[12px] font-normal text-[#9ca3af]">Optional</span>
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this campaign for? Helps your team."
              className="w-full rounded-lg border border-[#e5e7eb] px-3 py-2 text-[13px] text-[#111827] placeholder:text-[#9ca3af] focus:border-[#5e6bfa] focus:outline-none focus:ring-2 focus:ring-[#5e6bfa]/15 resize-none"
            />
          </div>

          {/* Tags */}
          <div>
            <label className="block text-[13px] font-medium text-[#111827] mb-1.5">
              Tags <span className="text-[12px] font-normal text-[#9ca3af]">Optional</span>
            </label>
            <div className="rounded-lg border border-[#e5e7eb] px-2.5 py-1.5 focus-within:border-[#5e6bfa] focus-within:ring-2 focus-within:ring-[#5e6bfa]/15">
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-1.5">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-md bg-[#eef0ff] px-2 py-0.5 text-[12px] font-medium text-[#4c58e8]"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => setTags(tags.filter((t) => t !== tag))}
                        className="hover:text-[#111827]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                disabled={tags.length >= 10}
                placeholder={tags.length >= 10 ? "Max 10 tags reached" : "Type and press Enter, up to 10"}
                className="w-full border-0 bg-transparent text-[13px] text-[#111827] placeholder:text-[#9ca3af] focus:outline-none py-0.5"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-[#f3f4f6] bg-white">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#e5e7eb] bg-white px-4 py-2 text-[13px] font-medium text-[#374151] hover:bg-[#f9fafb]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-lg bg-[#5e6bfa] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4c58e8] transition-colors shadow-xs"
          >
            Create and continue
          </button>
        </div>
      </form>
    </div>
  );
}
