# EngageLab Campaign 控制台交互原型（2.0.0）

> 基于 EngageLab Campaign 1.0 基线，升级为 **EngageLab Campaign 2.0.0 高保真可交互原型**。技术栈仍为 Next.js 16 + React 19 + TypeScript + Tailwind CSS v4，纯前端、零后端。

`main` 分支保留 `v1.0-baseline`。本原型在独立功能分支上交付，供 Vercel 生成 2.0 预览，不改写 1.0 基线。

## 项目概览

- **纯前端、零后端依赖**：无需数据库、API、环境变量。
- **状态持久化**：草稿、画布编排、提交、渠道设置、提醒忽略均写入 `localStorage` 键 `engagelab-campaign-clone-v2`。
- **重置演示数据**：
  1. 左侧二级导航顶部项目切换下拉中点击 **Reset demo data**；或
  2. 控制台执行 `localStorage.removeItem('engagelab-campaign-clone-v2'); location.reload();`

1.0 单渠道 Telegram 活动与 5 步向导完整保留。新建活动时可选择：

1. **Single-channel**：进入原 5 步向导（Channel → Audience → Content → Schedule & conversion → Review）。
2. **Omnichannel / Follow-up**：进入路径 × 日历时间轴编排画布。

---

## 产品 / 设计 / QA 速览

### 视觉外壳（保持 1.0）
- 左侧双栏导航、主色 `#5e6bfa`、Inter、12px 内容卡片、项目切换器与 Reset demo data。
- 全渠道画布使用浅灰网格底 `#fafafb` + `#eaecf0`，节点为 12px 白卡片，选中描边 `#5e6bfa`。

### 2.0 演示数据
| ID | 活动 | 说明 |
| --- | --- | --- |
| 201 | Holiday Omnichannel Wave | 双路径、Telegram 主发 + Email 未点击跟进 + SMS 失败补发、内容 A/B、对照组 |
| 202 | TG fail → Email fallback | 主步骤已完成，等待 Email 跨渠道补发（进行中） |
| 203 | Send Time Test · Weekend drop | 发送时间测试（待开始） |
| 204 | Omnichannel draft · Cart rescue | 草稿画布，WhatsApp 模板未填，可用于检查拦截 |
| 144–170 | 1.0 Telegram 存量活动 | 草稿 / 定时 / 完成 / 终止等状态保持可查看、复制、编辑 |

### 建议验收路径
1. `/campaign`：类型徽章、全渠道展开子步骤、筛选、暂停/恢复/终止/复制。
2. Create → Omnichannel：画布加路径、加步骤、左侧三页签、右侧跨渠道漏斗、A/B 与 Send Time Test。
3. `/campaign/201`：Overall / By step / By channel；Telegram 送达/展示/已读显示 Not supported。
4. `/calendar`：同一全渠道活动跨日展示主步骤与跟进步骤。
5. `/overview`、`/analytics`：多渠道对比与生命周期能力矩阵。
6. `/integrations`：Email / SMS / WhatsApp 卡片；占用中渠道停用拦截（46109）。
7. `/campaign/149/edit`：1.0 五步向导仍可走通。

---

## 研发指南

### 技术栈
- Next.js 16 App Router + React 19
- TypeScript strict
- Tailwind CSS v4、Lucide React
- 数据层：`src/lib/engagelab-seed.ts` + `engagelab-seed-v2.ts` + `engagelab-store.tsx`

### 目录结构
```text
src/
  app/
    campaign/page.tsx                 # 列表（类型徽章、展开步骤）
    campaign/[id]/page.tsx            # 详情报告（整体 / 步骤 / 渠道）
    campaign/[id]/edit/page.tsx       # 1.0 五步向导
    campaign/[id]/omni/page.tsx       # 2.0 全渠道编排画布
    overview/page.tsx
    calendar/page.tsx
    analytics/page.tsx
    integrations/page.tsx
  components/
    create-campaign-drawer.tsx        # 单渠道 / 全渠道入口
    channel-icons.tsx
    channel-previews.tsx
    telegram-preview.tsx
    engagelab-shell.tsx
  lib/
    engagelab-types.ts
    engagelab-omni.ts                 # 画布辅助、漏斗估算、渠道能力矩阵
    engagelab-seed.ts
    engagelab-seed-v2.ts
    engagelab-store.tsx
```

### 路由
| 路由 | 说明 |
| --- | --- |
| `/campaign` | 活动列表 |
| `/campaign/[id]/edit` | 单渠道 5 步向导；若活动是全渠道则重定向到画布 |
| `/campaign/[id]/omni` | 全渠道 / 跟进编排画布 |
| `/campaign/[id]` | 详情：Report / Configuration / Activity log |
| `/overview` `/calendar` `/analytics` `/integrations` | 概览、日历、洞察、集成 |

### 活动状态机（兼容 1.0，扩展全渠道语义）
- 顶层状态：`draft` `scheduled` `sending` `in_progress` `paused` `completed` `failed` `stopped`（1.0 的 `needs_attention` 仍可展示）。
- 全渠道活动状态由步骤汇总：主步骤发送中 → `sending`；主步骤完成、等待跟进 → `in_progress`。
- 步骤状态：`not_started` `preparing` `queued` `sending` `completed` `skipped` `paused` `failed` `stopped`。
- 操作：保存、提交、取消发送、暂停、恢复、终止、重试、复制、删除草稿。非草稿不可切换单渠道 ↔ 全渠道。

### 全渠道编排要点
- 最多 5 条路径，每条路径最多 10 步。
- 跟进支持相对延迟（小时/天）或绝对时间；过滤条件包括发送失败/无身份补发、未点击、未回复、未打开、未转化。
- 点亮渠道：Telegram Bot、Email、SMS、WhatsApp。App Push / Web Push 标记 Coming soon。
- 对照组在活动级按用户锁定，贯穿所有路径与步骤；A/B 与 Send Time Test 在划出对照组之后切分实验流量。
- 指标红线：Telegram 不展示送达 / 展示 / 已读，也不用发送成功数冒充送达。

### 本地运行
```bash
npm install
npm run dev
npx tsc --noEmit
npm run lint
npm run build
```

Vercel：将本分支作为 Preview 部署即可，无需环境变量。

---

## 设计 Token
- 画布底 `#f4f5f8`；内容卡片 `#ffffff`，圆角 12px，描边 `#eceef2`
- 主色 `#5e6bfa`（Hover `#4c58e8`，浅底 `#eef0ff`）
- 成功 `#16a34a`、警告 `#f59e0b`、错误 `#ef4444`
- 字体 Inter

## 1.0 兼容说明
- 存量 Telegram 活动继续走 5 步向导与原报告漏斗。
- 1.0 列表筛选、CSV 导出、Reset demo data 仍然可用。
- 权限码与 Console 挂载路径仍按 PRD 由外壳承载；本仓库是独立可交互原型。
