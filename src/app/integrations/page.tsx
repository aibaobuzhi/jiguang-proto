"use client";

import React, { useMemo, useState } from "react";
import { Plus, Search, Info, ExternalLink, X, CircleDashed } from "lucide-react";
import { useEngageLabStore } from "@/lib/engagelab-store";
import { ChannelIcon } from "@/components/channel-icons";
import { ChannelType, IntegrationChannel } from "@/lib/engagelab-types";

export default function IntegrationsPage() {
  const { state, updateChannel, addChannel, removeChannel, showToast } = useEngageLabStore();
  const [search, setSearch] = useState("");
  const [healthFilter, setHealthFilter] = useState<"all" | IntegrationChannel["health"]>("all");
  const [typeFilter, setTypeFilter] = useState<"all" | ChannelType>("all");
  const [blockInfo, setBlockInfo] = useState<{ channel: IntegrationChannel; names: string[] } | null>(null);

  // Modals
  const [settingsChannel, setSettingsChannel] = useState<IntegrationChannel | null>(null);
  const [settingsName, setSettingsName] = useState("");
  const [settingsRate, setSettingsRate] = useState(30);
  const [settingsWebhook, setSettingsWebhook] = useState("");
  const [settingsHealth, setSettingsHealth] = useState<IntegrationChannel["health"]>("Healthy");

  const [removeTarget, setRemoveTarget] = useState<IntegrationChannel | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [newBotName, setNewBotName] = useState("");

  const filtered = useMemo(() => {
    return state.channels.filter((ch) => {
      if (
        search.trim() &&
        !ch.name.toLowerCase().includes(search.trim().toLowerCase()) &&
        !ch.botUsername.toLowerCase().includes(search.trim().toLowerCase())
      ) {
        return false;
      }
      if (healthFilter !== "all" && ch.health !== healthFilter) return false;
      if (typeFilter !== "all" && ch.channelType !== typeFilter) return false;
      return true;
    });
  }, [state.channels, search, healthFilter, typeFilter]);

  const openSettings = (ch: IntegrationChannel) => {
    setSettingsChannel(ch);
    setSettingsName(ch.name);
    setSettingsRate(ch.ratePerSec);
    setSettingsWebhook(ch.webhookUrl);
    setSettingsHealth(ch.health);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsChannel) return;
    updateChannel(settingsChannel.id, {
      name: settingsName.trim() || settingsChannel.name,
      ratePerSec: settingsRate,
      webhookUrl: settingsWebhook.trim(),
      health: settingsHealth,
    });
    setSettingsChannel(null);
  };

  const handleAddChannel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBotName.trim()) return;
    addChannel({
      name: newBotName.trim(),
      botUsername: `@${newBotName.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_")}_bot`,
      channelType: "Telegram Bot",
      health: "Healthy",
      reachable: 10,
      ratePerSec: 30,
      highSpeedConditionsMet: 0,
      highSpeedTier: "Free",
      activeCampaigns: 0,
      usedBy: 1,
      avatarColor: "#5e6bfa",
      avatarLetter: newBotName.trim()[0].toUpperCase(),
      webhookUrl: "https://engagelab-consoles.qa.jpushoa.com/webhooks/tg/custom",
    });
    setNewBotName("");
    setAddOpen(false);
  };

  return (
    <div className="px-6 py-5 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-[20px] font-semibold text-[#111827] tracking-[-0.015em]">Integrations</h1>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#5e6bfa] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#4c58e8]"
        >
          <Plus className="h-4 w-4" />
          Add channel
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="relative w-[220px]">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by channel name or ac..."
              className="w-full rounded-lg border border-[#e5e7eb] pl-3 pr-8 py-1.5 text-[12.5px] focus:border-[#5e6bfa] focus:outline-none"
            />
            <Search className="h-3.5 w-3.5 text-[#9ca3af] absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>

          <select
            aria-label="Filter by health"
            value={healthFilter}
            onChange={(e) => setHealthFilter(e.target.value as "all" | IntegrationChannel["health"])}
            className="rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[12.5px] text-[#374151]"
          >
            <option value="all">Health</option>
            <option value="Healthy">Healthy</option>
            <option value="Degraded">Degraded</option>
            <option value="Disconnected">Disconnected</option>
          </select>
          <select
            aria-label="Filter by channel type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as "all" | ChannelType)}
            className="rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[12.5px] text-[#374151]"
          >
            <option value="all">All platforms</option>
            <option value="Telegram Bot">Telegram Bot</option>
            <option value="Email">Email</option>
            <option value="SMS">SMS</option>
            <option value="WhatsApp">WhatsApp</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => showToast("Customer integrations portal (Demo)")}
          className="inline-flex items-center gap-1 text-[12.5px] text-[#4b5563] hover:text-[#111827]"
        >
          <span>Customer integrations</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-[#eceef2] bg-white">
        <table className="w-full text-left border-collapse min-w-[780px]">
          <thead>
            <tr className="bg-[#f9fafb] border-b border-[#f0f1f5] text-[12px] font-medium text-[#6b7280]">
              <th className="py-2.5 px-4 w-[24%]">Channel</th>
              <th className="py-2.5 px-3 w-[13%]">Health</th>
              <th className="py-2.5 px-3 w-[12%]">
                <span className="inline-flex items-center gap-1">
                  Reachable
                  <Info className="h-3 w-3 text-[#9ca3af]" />
                </span>
              </th>
              <th className="py-2.5 px-3 w-[20%]">
                <span className="inline-flex items-center gap-1">
                  High-speed broadcast
                  <Info className="h-3 w-3 text-[#9ca3af]" />
                </span>
              </th>
              <th className="py-2.5 px-3 text-right w-[12%]">Active campaigns</th>
              <th className="py-2.5 px-3 text-right w-[8%]">Used by</th>
              <th className="py-2.5 px-4 w-[11%]">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f3f4f6] text-[13px]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[#9ca3af]">
                  No channels match your search.
                </td>
              </tr>
            ) : (
              filtered.map((ch) => (
                <tr key={ch.id} className="hover:bg-[#fafbff]">
                  <td className="py-3.5 px-4">
                    <div className="inline-flex items-center gap-2.5">
                      <ChannelIcon type={ch.channelType} className="h-5 w-5 shrink-0" />
                      <div>
                        <div className="font-medium text-[#111827]">{ch.name}</div>
                        <div className="text-[11px] text-[#9ca3af]">{ch.channelType}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-3">
                    <span className="inline-flex items-center gap-1.5 text-[13px] text-[#111827]">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          ch.health === "Healthy"
                            ? "bg-[#16a34a]"
                            : ch.health === "Degraded"
                            ? "bg-[#f59e0b]"
                            : "bg-[#ef4444]"
                        }`}
                      />
                      {ch.health}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 tabular-nums text-[#111827]">
                    <div>{ch.reachable.toLocaleString()}</div>
                    <div className="text-[11px] text-[#9ca3af]">+{ch.followers7d ?? 0} / 7d</div>
                  </td>
                  <td className="py-3.5 px-3">
                    <div className="flex flex-col">
                      <span className="inline-flex items-center gap-1.5 text-[12px] text-[#6b7280]">
                        <CircleDashed className="h-3.5 w-3.5 text-[#d1d5db]" />
                        {ch.channelType === "Telegram Bot" ? `${ch.highSpeedConditionsMet}/3 met` : "—"}
                      </span>
                      <span className="text-[11px] text-[#9ca3af] mt-0.5">
                        {ch.channelType === "Telegram Bot"
                          ? `${ch.highSpeedTier}${typeof ch.starsBalance === "number" ? ` · ${ch.starsBalance.toLocaleString()} Stars` : " · Stars unavailable"}`
                          : ch.unitPrice ?? "—"}
                      </span>
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums text-[#374151]">
                    {(() => {
                      const open = ["draft", "scheduled", "sending", "in_progress", "paused", "needs_attention"];
                      const count = state.campaigns.filter((c) => {
                        if (!open.includes(c.status)) return false;
                        if (c.channelId === ch.id) return true;
                        return (c.steps ?? []).some((s) => s.channelId === ch.id);
                      }).length;
                      return count > 0 ? count : "—";
                    })()}
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums text-[#374151]">
                    {(ch.usedByProducts ?? ["Campaign"]).join(", ")}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3 text-[12.5px]">
                      <button
                        type="button"
                        onClick={() => openSettings(ch)}
                        className="text-[#5e6bfa] hover:text-[#4c58e8] font-medium"
                      >
                        Settings
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const occupying = state.campaigns.filter((c) => {
                            const open = ["draft", "scheduled", "sending", "in_progress", "paused", "needs_attention"];
                            if (!open.includes(c.status)) return false;
                            if (c.channelId === ch.id) return true;
                            return (c.steps ?? []).some((s) => s.channelId === ch.id);
                          });
                          if (occupying.length > 0) {
                            setBlockInfo({ channel: ch, names: occupying.map((c) => c.name) });
                            return;
                          }
                          setRemoveTarget(ch);
                        }}
                        className="text-[#6b7280] hover:text-red-600"
                      >
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Settings Modal */}
      {settingsChannel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <form
            onSubmit={handleSaveSettings}
            className="w-full max-w-[440px] rounded-xl bg-white p-5 shadow-2xl border border-[#eceef2] space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-[#111827]">
                Channel Settings · {settingsChannel.name}
              </h3>
              <button
                type="button"
                onClick={() => setSettingsChannel(null)}
                className="text-[#9ca3af] hover:text-[#111827]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[12px] font-medium text-[#374151] mb-1">Channel display name</label>
                <input
                  type="text"
                  required
                  value={settingsName}
                  onChange={(e) => setSettingsName(e.target.value)}
                  className="w-full rounded-lg border border-[#e5e7eb] px-3 py-1.5 text-[13px] focus:border-[#5e6bfa] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-[#374151] mb-1">Rate limit (msg/s)</label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={settingsRate}
                    onChange={(e) => setSettingsRate(Number(e.target.value) || 30)}
                    className="w-full rounded-lg border border-[#e5e7eb] px-3 py-1.5 text-[13px] focus:border-[#5e6bfa] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#374151] mb-1">Health status</label>
                  <select
                    value={settingsHealth}
                    onChange={(e) => setSettingsHealth(e.target.value as IntegrationChannel["health"])}
                    className="w-full rounded-lg border border-[#e5e7eb] bg-white px-3 py-1.5 text-[13px]"
                  >
                    <option value="Healthy">Healthy</option>
                    <option value="Degraded">Degraded</option>
                    <option value="Disconnected">Disconnected</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#374151] mb-1">Webhook callback URL</label>
                <input
                  type="url"
                  value={settingsWebhook}
                  onChange={(e) => setSettingsWebhook(e.target.value)}
                  className="w-full rounded-lg border border-[#e5e7eb] px-3 py-1.5 text-[12.5px] font-mono focus:border-[#5e6bfa] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSettingsChannel(null)}
                className="rounded-lg border border-[#e5e7eb] px-3.5 py-1.5 text-[12.5px] text-[#374151] hover:bg-[#f9fafb]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#5e6bfa] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#4c58e8]"
              >
                Save changes
              </button>
            </div>
          </form>
        </div>
      )}

      {blockInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <div className="w-full max-w-[420px] rounded-xl bg-white p-5 shadow-2xl border border-[#eceef2] space-y-3">
            <h3 className="text-[15px] font-semibold text-[#111827]">Cannot disable channel</h3>
            <p className="text-[13px] text-[#6b7280]">
              {blockInfo.channel.name} is used by unfinished campaigns. Error code <strong>46109</strong>.
            </p>
            <ul className="text-[12.5px] text-[#374151] list-disc pl-5">
              {blockInfo.names.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setBlockInfo(null)}
                className="rounded-lg bg-[#5e6bfa] px-3.5 py-1.5 text-[12.5px] font-medium text-white"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Remove Confirmation Modal */}
      {removeTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <div className="w-full max-w-[390px] rounded-xl bg-white p-5 shadow-2xl border border-[#eceef2] space-y-4">
            <h3 className="text-[15px] font-semibold text-[#111827]">Remove channel?</h3>
            <p className="text-[13px] text-[#6b7280]">
              Removing <strong className="text-[#111827]">{removeTarget.name}</strong> disconnects it from{" "}
              {state.project}. Existing reports remain intact.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRemoveTarget(null)}
                className="rounded-lg border border-[#e5e7eb] px-3.5 py-1.5 text-[12.5px] text-[#374151] hover:bg-[#f9fafb]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  removeChannel(removeTarget.id);
                  setRemoveTarget(null);
                }}
                className="rounded-lg bg-red-600 px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-red-700"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Channel Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <form
            onSubmit={handleAddChannel}
            className="w-full max-w-[420px] rounded-xl bg-white p-5 shadow-2xl border border-[#eceef2] space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-[#111827]">Connect Telegram Bot</h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="text-[#9ca3af] hover:text-[#111827]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[12px] font-medium text-[#374151] mb-1">
                  Bot display name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newBotName}
                  onChange={(e) => setNewBotName(e.target.value)}
                  placeholder="e.g. QA-Campaign-7"
                  className="w-full rounded-lg border border-[#e5e7eb] px-3 py-1.5 text-[13px] focus:border-[#5e6bfa] focus:outline-none"
                />
              </div>
              <p className="text-[12px] text-[#6b7280]">
                Credentials stay in Customer. Campaign only enables the account for this product and never stores tokens.
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-lg border border-[#e5e7eb] px-3.5 py-1.5 text-[12.5px] text-[#374151] hover:bg-[#f9fafb]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#5e6bfa] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#4c58e8]"
              >
                Connect bot
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
