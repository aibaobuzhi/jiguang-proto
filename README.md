# EngageLab Campaign 控制台交互原型（独立前端复刻版）

> 基于 EngageLab QA 控制台实机采集的 26 张全流程截图，采用 Next.js 16 + React 19 + TypeScript + Tailwind CSS v4 构建的**纯前端高保真可交互原型**。

## 项目概览与纯前端零后端说明

- **纯前端、零后端依赖**：无需数据库、无需后端 API、无需任何环境变量（`.env`）或云服务配置，开箱即可本地预览或一键部署至 Vercel。
- **状态持久化机制**：所有 Campaign 草稿、创建/复制/删除操作、5 步向导配置、预检提交、渠道设置与删除、以及待处理提醒的忽略状态均保存在浏览器 `localStorage` 的 `engagelab-campaign-clone-v1` 键中。
- **重置演示数据**：
  1. 在页面左侧二级导航顶部的项目切换下拉（`QA-测试项目 ⇄`）中点击 **`Reset demo data`**；或
  2. 在浏览器控制台执行 `localStorage.removeItem('engagelab-campaign-clone-v1'); location.reload();` 即可恢复初始 QA 种子数据。

---

## 研发指南（Developer）

### 技术栈
- **框架**：Next.js 16 (App Router) + React 19
- **语言**：TypeScript (strict mode)
- **样式与图标**：Tailwind CSS v4、shadcn/ui 规范、Lucide React
- **数据层**：纯前端种子数据（`src/lib/engagelab-seed.ts`）+ React Context & `localStorage` Store（`src/lib/engagelab-store.tsx`）

### 目录结构
```text
engagelab-campaign-clone/
├── docs/
│   ├── design-references/engagelab/   # 26 张原始 QA 截图未随仓库分发，见下方归档说明
│   ├── research/engagelab/
│   │   └── page-brief.md              # Map + Observe 视觉规范与信息架构梳理
│   └── verification-screenshots/      # 14 张验收截图未随仓库分发，见下方归档说明
├── src/
│   ├── app/
│   │   ├── page.tsx                   # 根路径重定向至 /campaign
│   │   ├── layout.tsx                 # 全局 Inter 字体、StoreProvider 与双栏外壳
│   │   ├── globals.css                # EngageLab 设计 Token 与 Telegram 聊天背景样式
│   │   ├── campaign/
│   │   │   ├── page.tsx               # Campaign 列表页 + 右侧创建抽屉
│   │   │   └── [id]/
│   │   │       ├── page.tsx           # Campaign 详情页（Report / Configuration / Activity log）
│   │   │       └── edit/page.tsx      # 5 步创建/编辑向导 + 右侧实时受众预估面板
│   │   ├── overview/page.tsx          # Overview 仪表盘
│   │   ├── calendar/page.tsx          # Calendar 日历视图（Day/Week/Month/Year）
│   │   ├── analytics/page.tsx         # Analytics 分析页（Sending / Conversions）
│   │   └── integrations/page.tsx      # Integrations 渠道集成管理页
│   ├── components/
│   │   ├── engagelab-shell.tsx        # 左侧双栏导航（48px 图标轨 + 176px Campaign 菜单）
│   │   ├── status-badge.tsx           # 状态徽章与 Telegram 图标组件
│   │   ├── telegram-preview.tsx       # Telegram Bot 实时聊天预览组件
│   │   └── create-campaign-drawer.tsx # 右侧滑出创建 Campaign 抽屉
│   └── lib/
│       ├── engagelab-types.ts         # TypeScript 领域模型定义
│       ├── engagelab-seed.ts          # 初始 QA 种子数据与常量（渠道、分群、变量、活动）
│       └── engagelab-store.tsx        # 全局状态管理、预估计算器、CSV/Toast 与 localStorage 持久化
└── README.md
```

### 路由表
| 路由 | 页面名称 | 核心能力 |
| --- | --- | --- |
| `/` | 首页重定向 | 自动跳转至 `/campaign` |
| `/campaign` | Campaign 列表 | 6 个状态 Tab（实时计数）、搜索/标签/渠道/日期/排序/发送模式筛选、ID 一键复制、分页、右侧创建抽屉 |
| `/campaign/[id]` | Campaign 详情 | `Report`（漏斗/互动/交互式流失分析/定时曲线/Runs 表 + 真实 CSV 导出）、`Configuration`（配置摘要 + Telegram 预览）、`Activity log`（审计日志） |
| `/campaign/[id]/edit` | 5 步创建向导 | Step 1 Channel → Step 2 Audience → Step 3 Content → Step 4 Schedule & conversion → Step 5 Review（含 Preflight 预检与确认发布） |
| `/overview` | Overview 概览 | 发送中/待发送、Needs attention（可 Resolve/Dismiss）、5 项 KPI、趋势图、分渠道表、状态汇总与渠道健康度 |
| `/calendar` | Calendar 日历 | Day / Week / Month / Year 视图切换、状态/渠道/发送模式筛选、点击跳转详情、双击空白格新建活动 |
| `/analytics` | Analytics 分析 | Sending / Conversions 双 Tab、时间粒度切换、趋势曲线、Runs 筛选表与 CSV 导出 |
| `/integrations` | Integrations 集成 | Telegram Bot 列表、健康度与搜索筛选、`+ Add channel`、`Settings` 编辑弹窗、`Remove` 移除确认 |

### 本地运行与 Vercel 部署
```bash
# 安装依赖
npm install

# 本地开发
npm run dev

# 类型检查、代码规范与生产构建
npx tsc --noEmit
npm run lint
npm run build

# 启动生产服务（示例端口 3101）
npx next start -p 3101
```
- **Vercel 部署**：将本目录推送至独立 GitHub 仓库后，在 Vercel 选择 Next.js 预设直接部署，无需配置任何环境变量。

---

## 设计指南（Designer）

### 核心设计 Token
- **外层画布底色**：`#f4f5f8`；右侧主内容区为圆角 `12px` 的纯白卡片（`#ffffff`，边框 `#eceef2`）
- **左侧双栏导航**：
  - 一级产品图标轨：`48px`，顶部 EngageLab 圆形 `E` 标识，当前激活模块（Campaign）使用深色圆形底 `#18181b` + 白色图标
  - 二级 Campaign 菜单栏：`176px`，顶部 `QA-测试项目` 切换胶囊（`#e9ebf0`），激活导航项 `#e7e9ef` + 加粗文字
- **主品牌色**：`#5e6bfa`（Hover `#4c58e8`，浅底 `#eef0ff`）
- **语义色**：Completed/Healthy `#16a34a`、Stopped/Draft `#9ca3af`、Needs attention `#f59e0b`（浅橙底 `#fff8ed`）、Error `#ef4444`、Telegram 蓝 `#2aabee`
- **字体与圆角**：`Inter` 字体家族；按钮/输入框 `8px`，卡片 `12px`

### 原始参考资产索引
- **视觉与流程梳理文档**：`docs/research/engagelab/page-brief.md`
- **截图归档说明**：本仓库不包含 PNG 截图文件。26 张 EngageLab QA 原始采集截图与 14 张 Phase 4 渲染验收截图均归档保存在采集工作站本地，未随本基线仓库分发。
- **26 张实机截图索引**（文件名仅作采集对照，仓库内无对应 PNG）：
  - 列表与筛选：`01-campaign-list.png` ~ `05-list-draft-row-more-menu.png`
  - 详情页 3 Tab：`06-detail-report-top.png` ~ `09-detail-activity-log.png`
  - 创建抽屉与 5 步向导：`10-create-modal.png` ~ `22-wizard-5-review-preflight.png`
  - 侧边栏其余页面：`23-sidebar-overview.png` ~ `26-sidebar-integrations.png`
- **14 张验收截图**：归档于采集工作站本地的 `docs/verification-screenshots/` 目录，本仓库不提供这些文件。

---

## QA 验收清单（QA Checklist）

### 1. Campaign 列表（`/campaign`）
- [ ] 切换 `All / Needs attention / In progress / Scheduled / Drafts / Ended` 6 个 Tab，列表内容与 Tab 数量实时一致
- [ ] 关键词搜索（支持活动名与 `CP...` ID）、`All tags`、`All channels`、日期范围、排序与表头 `Schedule` 筛选均生效
- [ ] 悬停名称下方 ID 点击复制图标弹出 Toast 提示
- [ ] 草稿行支持 `Edit`、`Delete`、`⋮ -> Copy`；已结束行支持 `Report` 与 `Copy`
- [ ] 点击 `+ Create` 打开右侧抽屉，校验 64 字符计数、添加/删除 Tags（最多 10 个），提交后持久化并跳转至 5 步向导

### 2. Campaign 详情（`/campaign/170`）
- [ ] `Export CSV` 可触发真实 `.csv` 文件下载；`Copy Campaign` 克隆为新草稿并进入向导
- [ ] `Report` Tab：Reach 漏斗、Channel engagement、点击切换 Drop-off analysis 4 张阶段卡片、Send timing 曲线与 Runs 表展示正常
- [ ] `Configuration` Tab：左侧配置摘要与右侧 Telegram 预览（含 4 项发送开关）完整一致
- [ ] `Activity log` Tab：展示完整时间戳与操作人审计记录

### 3. 5 步创建向导（`/campaign/149/edit`）
- [ ] **Step 1 Channel**：渠道类型下拉仅 `Telegram Bot` 可选，其余 8 项标记 `Coming soon` 且禁用；切换发送渠道后右侧 `Audience estimate` 实时重算
- [ ] **Step 2 Audience**：切换 `Followers` 与 `Audience segments`（支持搜索勾选 Include/Exclude 分群芯片）；开启 `Holdout` 并调整百分比，右侧预估人数即时扣减
- [ ] **Step 3 Content**：HTML 工具栏（B/I/U/S/Code/Link）与 `Insert variable` 搜索插入可用；添加/删除 Media 与 Link buttons 时右侧 `Message preview` 同步更新；点击 `View breakdown` 展开预估明细浮层；`Send test` 弹窗可模拟发送测试
- [ ] **Step 4 Schedule & conversion**：切换 `Send now / Scheduled / Recurring`（周期与星期胶囊多选）、开启 `Track conversions` 后可配置 Target event / Attribution window / Revenue attribute
- [ ] **Step 5 Review**：各步骤 `Edit` 快捷返回正常；`Pre-send checks` 可检出过期定时并提供 `Fix` 跳转；修复后勾选确认框点击发布，状态持久化至 `localStorage` 并跳转至详情页

### 4. Overview / Calendar / Analytics / Integrations
- [ ] `/overview`：Needs attention 支持 `Resolve` 跳转与 `Dismiss` 持久化；Trend 支持 `Conversions / Sending` 切换
- [ ] `/calendar`：`Day / Week / Month / Year` 视图切换与筛选正常；点击活动芯片跳转对应页面；双击空白日期打开创建抽屉
- [ ] `/analytics`：`Sending / Conversions` Tab 切换、Runs 筛选与 `Export this page` CSV 导出正常
- [ ] `/integrations`：`+ Add channel`、`Settings` 编辑与 `Remove` 删除确认均持久化至 `localStorage`，刷新页面后状态保留；点击侧边栏 `Reset demo data` 可完整还原
