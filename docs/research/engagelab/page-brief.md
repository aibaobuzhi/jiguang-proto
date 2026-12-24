# EngageLab Campaign Console — Page Brief (Map & Observe)

## 1. Source Reference
- **Target Product**: EngageLab QA Console — Campaign Module
- **Captured Screenshots**: 26 raw QA screenshots (`01-campaign-list.png` through `26-sidebar-integrations.png`) and 14 verification screenshots are archived locally on the capture workstation and are not included in this repository.
- **UI Language**: English console chrome & labels, with authentic QA workspace data (`QA-测试项目`, `QA-Campaign-4`, `engagelab_julie_campaign2`, `qa-smoke`, Chinese/English segment names).

## 2. Visual & Design Tokens
- **Outer Shell Background**: `#f4f5f8`
- **Primary Canvas Card**: `#ffffff`, `border-radius: 12px`, subtle border `#eceef2`, outer margin `8px 8px 8px 0`
- **Left Dual-Column Sidebar**:
  - **Product Icon Rail**: `48px` width, `#f4f5f8` background, top EngageLab `E` logo mark, active Campaign module highlighted in circular dark badge (`#18181b` with white icon), bottom help `?` and `WW` avatar with `99+` badge.
  - **Campaign Secondary Nav**: `176px` width, `#f4f5f8` background, header title `Campaign`, project switcher pill (`QA-测试项目` with swap icon, `#eceef2` bg), 5 navigation items (`Overview`, `Calendar`, `Campaign`, `Analytics`, `Integrations`), active item pill `#e8eaf0` with `#111827` semibold text.
- **Primary Accent**: `#5e6bfa` (EngageLab Indigo), hover `#4c58e8`, soft tint `#eef0ff` / `#f0f2ff`
- **Semantic Colors**:
  - Completed / Healthy / Eligible bar: `#16a34a` / `#22c55e`
  - Stopped / Draft / Neutral: `#9ca3af` / `#6b7280`
  - Needs Attention / Warning: `#f59e0b` (card tint `#fff7ed`)
  - Error / Preflight Block: `#ef4444` (soft tint `#fef2f2`)
  - Telegram Brand Blue: `#2aabee`
- **Typography**: `Inter`, system-ui, sans-serif; Page titles `20px` semibold, Section headers `14px-15px` semibold, Body/Table `13px`, Meta/IDs `11px-12px` `#6b7280`.
- **Radii**: Inputs/Buttons `8px`, Cards `12px`, Badges/Pills `9999px` or `6px`.

## 3. Route Map
| Route | Page | Key Interactive Flows |
| --- | --- | --- |
| `/` | Redirect | Redirects to `/campaign` |
| `/campaign` | Campaign List | 6 status tabs with live counts, Search/Tag/Channel/Date/Sort/Schedule filters, copyable ID + toast, Report/Copy/Edit/Delete/More actions, pagination, slide-in Create Campaign Drawer |
| `/campaign/[id]` | Campaign Detail | Header actions (`Export CSV`, `Copy Campaign`), `Report` tab (Reach funnel, Channel engagement, interactive Drop-off analysis, Send timing SVG chart, Runs table), `Configuration` tab (summary + Telegram preview), `Activity log` tab |
| `/campaign/[id]/edit` | 5-Step Wizard | Step 1 Channel (`Telegram Bot` + 8 `Coming soon` types), Step 2 Audience (Followers vs Segments + Holdout %), Step 3 Content (HTML toolbar, Variable picker, Media, Link buttons, UTM, Live Telegram preview, Send test modal), Step 4 Schedule & conversion (Send now/Scheduled/Recurring, Timezone, Paid broadcast, Conversion goal), Step 5 Review (Summary + Preflight checks + Confirm delivery) + persistent right-side Audience Estimate with breakdown popover |
| `/overview` | Overview | Sending now/Coming up + Needs attention actionable card, 5 KPI cards, Trend chart (`Conversions`/`Sending`), By channel table, Campaigns by status & Connected channels |
| `/calendar` | Calendar | Day/Week/Month/Year views, status/channel/send-mode filters, clickable campaign chips, double-click empty cell to create, status legend |
| `/analytics` | Analytics | `Sending` & `Conversions` tabs, KPI cards, time-series SVG chart, filterable Runs table + CSV export |
| `/integrations` | Integrations | Connected Telegram Bots table, Health/Search filters, `+ Add channel`, `Settings` modal, `Remove` confirmation |

## 4. State & Persistence Model
- 100% client-side mock data seeded in `src/lib/engagelab-seed.ts`.
- Persisted in `localStorage` under key `engagelab-campaign-clone-v1`.
- Includes one-click `Reset demo data` in the sidebar project switcher menu.
