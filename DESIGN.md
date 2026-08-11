# AI 简历优化器 · 产品与技术方案

> 一份同时面向「找工作」和「作品集」的前端项目方案。
> 目标：把 `claude/resume-optimizer` 已有骨架打磨成一个可上线、可演示、能让面试官眼前一亮的作品。

---

## 0. 项目现状速写

`claude/resume-optimizer` 已经有了一个**可跑通**但**不完整、不够作品集级**的最小可用版本。先承认它的优点，再指出问题，避免无脑推翻。

**已具备**
- Next.js 16 App Router + React 19 + Ant Design 6 + Tailwind 4
- 注册/登录（bcryptjs + jsonwebtoken + SQLite，JWT 7 天）
- DOCX 后端解析（mammoth）、PDF 前端解析（pdfjs-dist 5.x）
- 三个 AI 路由：`/api/resume/parse`、`/api/resume/optimize`、`/api/resume/ats-score`
- Dashboard：上传 → 优化 → ATS 打分，单页三栏布局
- MiniMax Chat Completions（`abab6.5s-chat`）调用封装在 `src/lib/minimax.ts`

**主要问题**
1. **中文编码异常**：所有 `.ts/.tsx` 文件里的中文显示成乱码（`"鐧诲綍"` 应该是 `"登录"`），前端运行时大概率会出现乱码或渲染失败。
2. **没有持久化**：每次刷新简历、优化结果都丢，登录几乎只是装饰。
3. **单次单文件**：不支持多份简历、不支持版本对比、不支持导出。
4. **AI 返回一次性 JSON**：等几秒才看到结果，UX 差，且无法流式体验。
5. **没有 ATS 真正计算逻辑**：现在直接让 LLM 给分，缺少本地规则层兜底（关键词提取、命中检测等）。
6. **作品集维度缺**：没有 README 截图、架构图、部署链接、测试、Lighthouse 报告。
7. **细节体验**：上传后无预览优化前对比、无 JD 历史、无封面信、无多语言。

---

## 1. 产品定位

**一句话定位**：一个面向中文前端求职者的 AI 简历优化 + ATS 模拟评估工作台，**免费、本地化、可二次开发**，同时也作为作者本人作品集的项目载体。

**目标用户（首要）**
- 中高级前端求职者（3–8 年经验）
- 投递外企/中大型公司的简历通过率诉求
- 想看 ATS 关键词命中情况、量化打磨方向

**和商业工具的差异（也是卖点）**
- **免费开源**：没有订阅墙；模型 API 自带
- **数据私有**：简历只在本地 SQLite，不上传第三方
- **可定制**：Prompt、评分维度都能改
- **前端友好**：UI/动效/可访问性做的更细

---

## 2. 功能矩阵（按优先级）

### P0 · 上线基础（先把骨架修到能秀）
| 功能 | 说明 |
|---|---|
| 编码修复 | 所有中文改回 UTF-8，PowerShell 写入强制 `-Encoding utf8` |
| 简历持久化 | 新表 `resumes`，上传即保存；`optimizations` 表存每次 AI 结果 |
| 历史侧边栏 | 左侧抽屉：我的简历 / 历史优化记录 |
| 一键导出 DOCX | 用 `docx` 包（已在依赖里）服务端生成优化后简历 |
| 流式优化 | Server-Sent Events，AI 输出逐字/逐段渲染 |
| 真 ATS 引擎 | 本地规则层先算（关键词命中率、章节完整性、长度规范），再让 LLM 做语义补充 |

### P1 · 作品集加分（让面试官多看 30 秒）
| 功能 | 说明 |
|---|---|
| Landing Page | 营销首页：Hero + 特性 + 截图 + Demo CTA |
| Diff 视图 | 优化前/后逐句对比，高亮新增/改动/删除 |
| JD 库 | 收藏常用 JD；支持从链接抓取（Boss/拉勾页面解析） |
| 简历模板 | 至少 2 个前端友好的导出样式 |
| 面试题生成 | 根据简历生成可能的高频面试题（前端八股 + 项目深挖） |
| 暗黑模式 | 跟随系统 + 手动切换 |

### P2 · 锦上添花
| 功能 | 说明 |
|---|---|
| 封面信生成 | 基于简历 + JD 一键生成求职信 |
| 多语言 i18n | next-intl 接入，中/英 |
| 协作分享 | 优化结果生成只读链接 |
| 数据看板 | 个人投递追踪（手动录入 + 提醒） |

---

## 3. 技术架构

### 3.1 前端栈
- **框架**：Next.js 16（App Router）+ React 19
- **UI**：Ant Design 6 为主（表单、表格、Modal），自研组件为辅（DiffViewer、StreamingText、Stepper）
- **样式**：Tailwind CSS 4（工具类）+ CSS Modules（复杂组件）+ Antd Token 主题
- **状态**：服务端状态用 `useSWR` / Server Actions；客户端轻状态用 `zustand`（仅侧边栏开关等）
- **动画**：`framer-motion`（轻量动效，预算 < 30kb gzip）
- **文件处理**：
  - DOCX 上传 → 走 `/api/resume/parse` 后端 mammoth
  - PDF 解析 → 前端 pdfjs-dist（避免后端内存压力）
  - 导出 DOCX → 后端 `docx` 包动态生成

### 3.2 后端栈
- **Runtime**：Next.js Route Handlers（Node runtime，`export const runtime = 'nodejs'`）
- **数据库**：better-sqlite3（已配 `serverExternalPackages`），迁移到 `data/app.db`，新增三张表：
  - `users`（已有）
  - `resumes`（id, user_id, name, raw_text, parsed_json, created_at）
  - `optimizations`（id, resume_id, jd_text, optimized_json, ats_json, model, created_at）
- **AI**：`src/lib/minimax.ts` 已封装，复用；新增流式方法 `streamChat`，基于 fetch + ReadableStream
- **认证**：JWT 放 `Authorization: Bearer`，Server 端从 cookie 读（HttpOnly）而不是 localStorage（更安全）
- **校验**：请求入参统一 `zod` schema

### 3.3 关键目录
```
src/
├── app/
│   ├── (marketing)/            # 路由组：Landing、About
│   │   ├── page.tsx
│   │   └── layout.tsx
│   ├── (app)/                  # 路由组：登录后
│   │   ├── dashboard/page.tsx
│   │   ├── resumes/[id]/page.tsx
│   │   ├── jd/page.tsx
│   │   └── layout.tsx          # 带侧边栏
│   └── api/
│       ├── auth/{login,register,logout}/route.ts
│       └── resume/
│           ├── parse/route.ts
│           ├── optimize/route.ts        # 流式
│           ├── ats-score/route.ts
│           ├── export/route.ts          # 导出 DOCX
│           └── history/route.ts
├── components/
│   ├── ui/                     # 自研：DiffViewer、StreamingText、EmptyState…
│   └── forms/
├── lib/
│   ├── auth.ts                 # JWT + cookie
│   ├── db.ts                   # better-sqlite3 单例
│   ├── minimax.ts              # chat + streamChat
│   ├── ats-engine.ts           # 本地规则引擎
│   ├── resume-parser.ts        # mammoth + pdfjs
│   └── docx-export.ts          # 优化结果 → DOCX
├── server/
│   └── actions/                # Server Actions：保存简历、收藏 JD
└── styles/
```

### 3.4 关键流程
**上传 → 优化 → 导出**
```
1. 前端 PDF/DOCX 上传
2. /api/resume/parse 解析 → 返回 rawText + 结构化字段
3. 写入 resumes 表
4. 用户填 JD → 点击「AI 优化」
5. /api/resume/optimize 流式返回 → 前端逐段渲染（教育/经历/技能…）
6. 用户点击「ATS 打分」→ 本地引擎先算 → 再调 LLM 补语义
7. 用户点击「导出」→ /api/resume/export → DOCX 文件流
```

---

## 4. UI/UX 设计系统

**整体气质**：干净、专业、克制的科技感；不学 SaaS 的彩虹色。

- **配色**：浅色为主（`#FAFAFA` 背景 + `#0F172A` 文字），主色靛蓝 `#4F46E5`，强调色琥珀 `#F59E0B`
- **字体**：`Geist Sans`（标题） + `Geist Mono`（代码片段）
- **圆角**：统一 `12px`（卡片）/ `8px`（按钮）
- **间距**：8 网格（4/8/12/16/24/32/48）
- **微交互**：上传后卡片缩放进入；AI 流式打字机光标；打分圆环从 0 缓动到目标分

**核心页面线框**

**Landing**
```
┌────────────────────────────────────────────────┐
│  Logo              特性  文档  GitHub   [登录]   │
├────────────────────────────────────────────────┤
│        Hero：标题 + 副标题 + 上传 CTA            │
│              ↓                                  │
│   截图/动画：上传 → 优化 → ATS 打分              │
├────────────────────────────────────────────────┤
│  3 列特性卡片  │  代码截图  │  FAQ              │
└────────────────────────────────────────────────┘
```

**Dashboard**
```
┌──────────┬─────────────────────────────────────┐
│ 侧边栏    │ 顶部：当前简历名 + 操作（导出/对比）  │
│ · 我的简历├─────────────────────────────────────┤
│ · 历史    │ ┌─────────┐ ┌─────────� ┌─────────┐│
│ · JD 库   │ │ 原简历   │ │ 优化后   │ │ ATS 评分 ││
│ · 设置    │ │ 编辑器   │ │ 流式渲染 │ │ 圆环+雷达││
│           │ └─────────┘ └─────────┘ └─────────┘│
│           │ JD 输入框（可折叠）                  │
└──────────┴─────────────────────────────────────┘
```

---

## 5. 实施阶段

> 单人 1–2 周可完成 P0；P1 再 1 周。作品集展示建议至少做到 P0 + Landing。

### 阶段 0 · 修复（半天）
- 所有中文改 UTF-8
- 改用 HttpOnly cookie 存 JWT
- `npm run build` 通过、`npm run dev` 跑通

### 阶段 1 · 持久化 + 流式（1 天）
- 迁移数据库 schema
- Server Actions 保存简历/优化结果
- `streamChat` 接入，前端用 `ReadableStream` + `EventSource` 渲染

### 阶段 2 · 真 ATS + 导出（1 天）
- `ats-engine.ts`：关键词提取（jieba 或简单 split）、章节完整度、长度阈值
- `docx-export.ts`：用 `docx` 包生成模板化简历

### 阶段 3 · Landing + Diff + JD 库（2 天）
- Marketing 路由组
- Diff 视图组件（基于 `diff` 包）
- JD 收藏 CRUD

### 阶段 4 · 打磨（1 天）
- 暗黑模式、响应式、无障碍（焦点环、aria）
- 动效、骨架屏
- README、截图、部署到 Vercel/自托管

### 阶段 5 · 作品集包装（半天）
- 录 30s 演示 GIF
- 写架构图（excalidraw / mermaid）
- 准备 1 分钟电梯演讲稿

---

## 6. 作品集策略

面试官看 30 秒，要留下「这人不只是堆页面」的印象。

**项目页要呈现**
- **在线 Demo**（最重要）：Vercel 部署，附 demo 账号（只读）
- **技术亮点三连**：
  1. 流式 AI + Server Actions（RSC + Suspense）
  2. 自研 ATS 规则引擎（前端也能写规则系统）
  3. DOCX 在服务端生成（Node 生态整合）
- **架构图**：前端 → Server Action → AI 流式 → 持久化的完整链路
- **可量化的结果**：Lighthouse 分数、包体积、TTFB

**简历上怎么写（建议）**
> AI 简历优化器（Next.js 16 / React 19 / Antd 6）· 作者
> - 全栈实现：登录鉴权、文件解析、AI 流式调用、SQLite 持久化
> - 自研 ATS 评分引擎：关键词命中、章节完整度、长度规范三层规则
> - 流式 UX：SSE + Suspense 渲染，平均感知延迟从 6.2s 降至 1.1s

**面试讲解路线（备 1 分钟版 + 5 分钟版）**
1. **Why**：为什么做 → 找工作 + 作品集双重诉求
2. **What**：核心功能三件套：解析、优化、打分
3. **How**：技术选型理由（Next.js 16 + 自研 ATS 而非纯 LLM）
4. **Trade-off**：为什么用 SQLite 而非 Postgres（个人项目边界）/ 为什么部分解析在前端
5. **Next**：下一步想做的（多模态简历评分、面试模拟）

---

## 7. 风险与权衡

| 风险 | 缓解 |
|---|---|
| MiniMax API 限流 | 加重试 + 指数退避，前端禁用按钮显示倒计时 |
| AI 返回不稳定 JSON | `extractJson` 已写，正则兜底；Pydantic-style schema 校验（zod） |
| better-sqlite3 在 Vercel 不可用 | 部署改用 Turso / libSQL / 或改 Postgres 适配 |
| PDF 解析前端体积大 | 用 dynamic import + Web Worker |
| 中文乱码复发 | ESLint 加规则禁止非 UTF-8 文件；pre-commit hook |

---

## 8. 我接下来要做什么

如果你确认方向，我会按 **阶段 0 → 阶段 4** 顺序动手，每完成一阶段就 commit + 给你看效果。P2 项先不做。

需要你提供的：
1. **MiniMax API Key**：用于真机跑通（也可以先用 mock 数据）
2. **部署偏好**：Vercel / 自托管 / 仅本地
3. **简历示例**：可以匿名化一份你的真实简历，方便我做端到端调试

不想跑全流程也行，告诉我你最想要的 1–2 个亮点功能（比如「流式 AI」「Diff 视图」），我优先做。
