"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  Megaphone,
  GitBranch,
  MessageSquare,
  BellRing,
  Clock,
  Smartphone,
  Send,
  Mail,
  MessageCircle,
  MessagesSquare,
  BarChart3,
  ShieldCheck,
  Shield,
  HelpCircle,
  ArrowLeftRight,
  RotateCcw,
  Check,
  Headphones,
} from "lucide-react";
import { useEngageLabStore } from "@/lib/engagelab-store";

const NAV_ITEMS = [
  { href: "/overview", label: "Overview" },
  { href: "/calendar", label: "Calendar" },
  { href: "/campaign", label: "Campaign" },
  { href: "/analytics", label: "Analytics" },
  { href: "/integrations", label: "Integrations" },
];

const PROJECTS = ["QA-测试项目", "qa环境-MA测试", "EngageLab-Prod-SG"];

export function EngageLabShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { state, setProject, resetDemoData, showToast } = useEngageLabStore();
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setProjectMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const isNavActive = (href: string) => {
    if (href === "/campaign") {
      return pathname === "/" || pathname.startsWith("/campaign");
    }
    return pathname.startsWith(href);
  };

  return (
    <div className="flex min-h-screen w-full bg-[#f4f5f8] text-[#111827]">
      {/* Column 1: Leftmost Product Icon Rail (48px) */}
      <aside className="w-[48px] shrink-0 flex flex-col items-center py-3 bg-[#f4f5f8] select-none sticky top-0 h-screen">
        {/* EngageLab E logo */}
        <Link
          href="/campaign"
          title="EngageLab Console"
          className="flex h-7 w-7 items-center justify-center rounded-full border-[1.5px] border-[#1f2937] text-[13px] font-bold tracking-tight text-[#1f2937] hover:border-[#5e6bfa] hover:text-[#5e6bfa] transition-colors mb-3"
        >
          E
        </Link>

        {/* Product icons */}
        <div className="flex flex-col items-center gap-2.5 flex-1">
          <button
            type="button"
            title="All Products"
            onClick={() => showToast("EngageLab Product Switcher (Demo)")}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#4b5563] hover:bg-[#e5e7eb]/70 transition-colors"
          >
            <LayoutGrid className="h-[17px] w-[17px]" />
          </button>

          {/* Active Campaign dark circle */}
          <Link
            href="/campaign"
            title="Campaign"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#18181b] text-white shadow-sm"
          >
            <Megaphone className="h-[15px] w-[15px]" />
          </Link>

          {[
            { icon: GitBranch, label: "Marketing Automation" },
            { icon: MessageSquare, label: "LiveChat" },
            { icon: BellRing, label: "AppPush" },
            { icon: Clock, label: "WebPush" },
          ].map(({ icon: Icon, label }) => (
            <button
              key={label}
              type="button"
              title={label}
              onClick={() => showToast(`${label} module is outside this Campaign prototype`)}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[#6b7280] hover:bg-[#e5e7eb]/70 hover:text-[#111827] transition-colors"
            >
              <Icon className="h-[16px] w-[16px]" />
            </button>
          ))}

          <div className="w-5 border-t border-[#e5e7eb] my-0.5" />

          {[
            { icon: Smartphone, label: "OTP / SMS" },
            { icon: Send, label: "Telegram" },
            { icon: Mail, label: "Email" },
            { icon: MessageCircle, label: "WhatsApp" },
            { icon: MessagesSquare, label: "RCS" },
          ].map(({ icon: Icon, label }) => (
            <button
              key={label}
              type="button"
              title={label}
              onClick={() => showToast(`${label} channel gateway`)}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[#6b7280] hover:bg-[#e5e7eb]/70 hover:text-[#111827] transition-colors"
            >
              <Icon className="h-[15px] w-[15px]" />
            </button>
          ))}

          <div className="w-5 border-t border-[#e5e7eb] my-0.5" />

          {[
            { icon: BarChart3, label: "CDP" },
            { icon: ShieldCheck, label: "Security" },
            { icon: Shield, label: "Admin" },
          ].map(({ icon: Icon, label }) => (
            <button
              key={label}
              type="button"
              title={label}
              onClick={() => showToast(`${label} settings`)}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[#6b7280] hover:bg-[#e5e7eb]/70 hover:text-[#111827] transition-colors"
            >
              <Icon className="h-[15px] w-[15px]" />
            </button>
          ))}
        </div>

        {/* Bottom help & avatar */}
        <div className="flex flex-col items-center gap-3 pt-2">
          <button
            type="button"
            title="Help & Documentation"
            onClick={() => showToast("EngageLab Campaign Docs (QA Prototype)")}
            className="flex h-7 w-7 items-center justify-center rounded-full text-[#6b7280] hover:bg-[#e5e7eb]/70 hover:text-[#111827]"
          >
            <HelpCircle className="h-[16px] w-[16px]" />
          </button>

          <button
            type="button"
            title="Account (julie.li@jiguang.cn)"
            onClick={() => showToast("Signed in as julie.li@jiguang.cn (QA)")}
            className="relative flex h-7 w-7 items-center justify-center rounded-full bg-[#1f2937] text-[10px] font-semibold text-white"
          >
            WW
            <span className="absolute -top-1.5 -right-1.5 rounded-full bg-[#ef4444] px-1 py-0 text-[9px] font-semibold leading-[14px] text-white">
              99+
            </span>
          </button>
        </div>
      </aside>

      {/* Column 2: Secondary Campaign Sidebar (176px) */}
      <aside className="w-[176px] shrink-0 flex flex-col px-2.5 py-3.5 bg-[#f4f5f8] sticky top-0 h-screen select-none">
        <div className="px-2 mb-2.5">
          <span className="text-[14px] font-semibold text-[#111827] tracking-[-0.01em]">
            Campaign
          </span>
        </div>

        {/* Project switcher pill */}
        <div className="relative mb-3" ref={menuRef}>
          <button
            type="button"
            onClick={() => setProjectMenuOpen((v) => !v)}
            className="w-full flex items-center justify-between rounded-lg bg-[#e9ebf0]/80 hover:bg-[#e2e5ec] px-2.5 py-1.5 text-[12px] font-medium text-[#374151] transition-colors"
          >
            <span className="truncate">{state.project}</span>
            <ArrowLeftRight className="h-3.5 w-3.5 text-[#6b7280] shrink-0 ml-1.5" />
          </button>

          {projectMenuOpen && (
            <div className="absolute left-0 top-full mt-1.5 w-[210px] rounded-xl bg-white border border-[#e5e7eb] shadow-lg py-1.5 z-50">
              <div className="px-3 py-1 text-[11px] font-medium text-[#9ca3af] uppercase tracking-wider">
                Switch project
              </div>
              {PROJECTS.map((proj) => (
                <button
                  key={proj}
                  type="button"
                  onClick={() => {
                    setProject(proj);
                    setProjectMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-1.5 text-[12.5px] text-[#1f2937] hover:bg-[#f3f4f6] transition-colors"
                >
                  <span className="truncate">{proj}</span>
                  {state.project === proj && <Check className="h-3.5 w-3.5 text-[#5e6bfa]" />}
                </button>
              ))}
              <div className="my-1 border-t border-[#f3f4f6]" />
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setProjectMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-[12px] text-[#5e6bfa] hover:bg-[#eef0ff] transition-colors font-medium"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset demo data
              </button>
            </div>
          )}
        </div>

        {/* Navigation links */}
        <nav className="flex flex-col gap-0.5 flex-1">
          {NAV_ITEMS.map((item) => {
            const active = isNavActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-2.5 py-2 text-[13px] transition-colors ${
                  active
                    ? "bg-[#e7e9ef] font-semibold text-[#111827]"
                    : "font-normal text-[#4b5563] hover:bg-[#eceef3] hover:text-[#111827]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Floating Rounded White Card */}
      <main className="flex-1 min-w-0 py-2 pr-2">
        <div className="min-h-[calc(100vh-16px)] w-full rounded-[12px] bg-white border border-[#eceef2] shadow-[0_1px_2px_rgba(16,24,40,0.03)] overflow-x-hidden">
          {children}
        </div>
      </main>

      {/* Bottom-right floating support headset FAB */}
      <button
        type="button"
        title="EngageLab Support"
        onClick={() => showToast("EngageLab Support Assistant (Demo)")}
        className="fixed bottom-5 right-5 z-40 flex h-9 w-9 items-center justify-center rounded-full bg-[#6d7cff] text-white shadow-md hover:bg-[#5e6bfa] transition-colors"
      >
        <Headphones className="h-4 w-4" />
      </button>
    </div>
  );
}
