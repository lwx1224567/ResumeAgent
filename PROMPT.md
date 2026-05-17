# ResumeAgent — 多 Agent 协作简历优化系统

> Next.js 14 + DeepSeek API + 6 专家 Agent + AgentBus 通信总线

---

## 一、项目概述

**ResumeAgent** 是一个基于多 Agent 协作的 AI 简历优化 Web 应用。用户输入散乱的个人经历，系统调度 6 个专业 Agent 协作完成从解析、撰写、匹配分析到质量审查的完整链路，输出 ATS 友好、针对岗位定制化的专业简历。

### 核心痛点与解决方案

| 痛点 | 表现 | AI 解决方案 |
|------|------|------------|
| **表达层** | 经历写成流水账，"负责XX""参与YY"，缺乏专业感 | ResumeWriter Agent 用 STAR 法则重写 + 强动词替换 + 量化增强 |
| **匹配层** | 一份简历海投所有岗位，HR 3 秒扫描关键词不对直接扔掉 | JDAnalyzer + MatchAnalyzer 双 Agent 协作，自动提取 JD 要求并调整简历侧重点 |
| **反馈层** | 投了没面试，不知道是简历还是策略问题 | Reviewer Agent 独立审查 ATS 兼容性 + 关键词覆盖率，不通过退回重做 |

### 技术栈

| 层级 | 技术 |
|------|------|
| 前端框架 | Next.js 14 (App Router) + TypeScript + Tailwind CSS |
| 状态管理 | Zustand |
| AI 服务 | DeepSeek API (deepseek-chat) |
| 数据库 | SQLite + Prisma ORM |
| 简历导出 | html2canvas + jsPDF |
| Agent 架构 | 自研 Agent 基类 + AgentBus 通信总线 + AgentRegistry + AgentSession |

---

## 二、多 Agent 架构

### 架构全景图

```
                          ┌─────────────────────────┐
                          │    Orchestrator Agent     │
                          │   "理解意图 → 拆解任务    │
                          │    → 调度专家 → 汇总结果"  │
                          └───┬─────┬─────┬─────┬───┘
                              │     │     │     │
          ┌───────────────────┘     │     │     └───────────────────┐
          ▼                         ▼     ▼                         ▼
┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────┐
│ ProfileExtractor │  │   ResumeWriter   │  │   JDAnalyzer     │  │  MatchAnaly- │
│   经历提取Agent   │  │   简历撰写Agent   │  │   JD分析Agent    │  │  zer 匹配Agent│
│                  │  │                  │  │                  │  │              │
│ · 自由文本解析   │  │ · STAR法则改写   │  │ · 硬/软技能提取  │  │ · 多维度对比 │
│ · 实体抽取       │  │ · 量化增强       │  │ · 关键词识别     │  │ · 差距分析   │
│ · 模糊描述检测   │  │ · 强动词替换     │  │ · 隐性需求推断   │  │ · 调整策略   │
│ · 追问生成       │  │ · 个人总结撰写   │  │                  │  │              │
└──────────────────┘  └──────────────────┘  └──────────────────┘  └──────────────┘
                                                     │
                                                     ▼
                                          ┌──────────────────┐
                                          │  Reviewer Agent   │
                                          │   审查Agent        │
                                          │                  │
                                          │ · ATS 兼容性审查 │
                                          │ · 关键词覆盖检查  │
                                          │ · 质量评分       │
                                          │ · 否决→退回重做   │
                                          └──────────────────┘
```

### 6 个 Agent 的输入/输出契约

| Agent | 输入 | 输出 | 专属工具 |
|-------|------|------|---------|
| **Orchestrator** | 用户自然语言请求 | 任务计划 + 汇总结果 | `plan_tasks`, `delegate` |
| **ProfileExtractor** | 自由文本经历 | `{entities, profile, missingFields, followUpQuestions, fuzzyDescriptions}` | `extract_entities`, `detect_fuzzy` |
| **ResumeWriter** | `StructuredProfile` + 关键词 + 调整指令 | `{summary, experiences[{bullets, highlights}]}` | `to_star_format`, `quantify`, `replace_weak_verbs` |
| **JDAnalyzer** | 原始 JD 文本 | `{title, hardSkills, softSkills, keywords, implicitReqs, ...}` | `extract_skills`, `infer_implicit_reqs` |
| **MatchAnalyzer** | `Profile + ParsedJD` | `{overallScore, skillGap, experienceGap, keywordOverlap, adjustmentPlan[]}` | `compare_skills`, `score_experience` |
| **Reviewer** | 简历内容 + 目标 JD | `{pass, score, issues[], suggestions[], atsScore, keywordCoverage}` | `check_ats`, `verify_keywords` |

### Agent 间通信：AgentBus

Agent 之间不直接调用，而是通过 **AgentBus 通信总线** 传递消息：

```
Agent A                    AgentBus                   Agent B
   │                          │                          │
   ├──sendMessage(to,msg)──→  │                          │
   │                          ├──onMessage handler──→    │
   │                          │                          ├──execute(task)
   │                          │          response ──────→│
   │   ←── AgentMessage ──────┤                          │
```

消息类型：`request` | `response` | `review` | `revision` | `delegate`

### 核心协作流程

**流程 1：简历生成（3 Agent）**

```
用户输入原始经历
  │
Orchestrator: 判断意图 → create_resume
  │
  ├─→ ProfileExtractor: 解析经历 → 结构化 Profile + 追问
  │
  ├─→ ResumeWriter: 接收 Profile → STAR 改写 → 生成 bullets
  │
  └─→ Reviewer: 审查质量 → pass? 
        ├─ YES → 输出最终简历
        └─ NO  → 退回 ResumeWriter 修订（最多 3 轮）
```

**流程 2：岗位优化（4 Agent）**

```
用户粘贴 JD + 简历
  │
Orchestrator: 判断意图 → optimize_for_job
  │
  ├─→ JDAnalyzer: 解析 JD → 提取技能/关键词/隐性需求
  │
  ├─→ MatchAnalyzer: Profile vs JD 对比 → 匹配度 + 差距 + 调整计划
  │
  ├─→ ResumeWriter: 按调整计划执行改写
  │
  └─→ Reviewer: 验证修改后关键词覆盖率 → 通过/退回
```

**流程 3：迭代优化（Agent 间双向通信）**

```
MatchAnalyzer → ResumeWriter: "把第2段经历措辞偏向团队管理方向"
ResumeWriter → MatchAnalyzer: "改写完毕，新版本请核查"
MatchAnalyzer → ResumeWriter: "团队管理关键词密度不够，再强化"
ResumeWriter → MatchAnalyzer: "二次修订完成"
  │
  └─→ 最终给 Reviewer 审查
```

---

## 三、项目文件结构

```
ResumeAgent/
├── prisma/
│   └── schema.prisma              # 数据模型（Profile/Experience/Education/Skill/Resume/Job/Application）
├── src/
│   ├── agents/                    # 多 Agent 系统核心
│   │   ├── types.ts               # Agent 间通信类型（50+ 类型定义）
│   │   ├── base.ts                # Agent 基类 + AgentBus + AgentRegistry
│   │   ├── session.ts             # AgentSession 会话管理（装配 6 Agent + 编排流程）
│   │   ├── orchestrator.ts        # 意图识别 → 任务拆解 → 调度
│   │   ├── profile-extractor.ts   # 实体抽取 + 模糊检测 + 追问
│   │   ├── resume-writer.ts       # STAR 重写 + 量化 + 动词替换 + 修订模式
│   │   ├── jd-analyzer.ts         # JD 解析 + 隐性需求推断
│   │   ├── match-analyzer.ts      # 多维度匹配 + 调整计划
│   │   ├── reviewer.ts            # ATS 审查 + 质量评分 + 否决权
│   │   └── index.ts               # Barrel export
│   ├── app/
│   │   ├── page.tsx               # 首页
│   │   ├── layout.tsx             # 根布局
│   │   ├── globals.css            # Tailwind + 设计系统
│   │   ├── profile/page.tsx       # 三步表单（基本信息/经历/技能）
│   │   ├── resume/page.tsx        # 简历预览 + PDF 导出
│   │   ├── jobs/page.tsx          # 岗位优化（粘贴 JD → Agent 分析）
│   │   └── api/
│   │       ├── agent/route.ts     # 统一 Agent API 入口（5 种 action）
│   │       ├── polish/route.ts    # 单步润色 API（向后兼容）
│   │       ├── profile/route.ts   # Profile CRUD API
│   │       └── parse-jd/route.ts  # JD 解析 API（向后兼容）
│   ├── components/
│   │   ├── Header.tsx             # 导航栏
│   │   ├── ExperienceEditor.tsx   # 经历编辑 + 多 Agent 润色按钮
│   │   ├── SkillEditor.tsx        # 技能标签管理
│   │   ├── ResumePreview.tsx      # 简历预览 + PDF 导出
│   │   ├── AgentThinking.tsx      # Agent 执行轨迹面板（展开/折叠/工具调用/耗时）
│   │   └── AgentChain.tsx         # Agent 调用链可视化（箭头连接）
│   ├── lib/
│   │   ├── ai-client.ts           # DeepSeek API 客户端
│   │   ├── agent-functions.ts     # 向后兼容函数（polishExperience 等）
│   │   ├── claude.ts              # 向后兼容重导出
│   │   ├── prompts.ts             # AI Prompt 模板
│   │   ├── db.ts                  # Prisma 单例
│   │   └── utils.ts               # 工具函数（cn）
│   ├── store/
│   │   └── profile.ts             # Zustand 全局状态
│   └── types/
│       └── index.ts               # TypeScript 类型定义
├── .env                           # 环境变量（DEEPSEEK_API_KEY）
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── next.config.mjs
```

---

## 四、核心 Agent 类设计

### Agent 基类

```typescript
abstract class Agent {
  readonly id: string;
  abstract readonly identity: AgentIdentity;   // name + role + description
  abstract readonly systemPrompt: string;       // 专属 System Prompt
  abstract readonly tools: Tool[];              // DeepSeek function calling 工具

  // 执行任务
  abstract execute(task: AgentTask): Promise<AgentResult>;

  // 调用 AI
  async askAI(systemPrompt, userMessage, options?): Promise<string>;

  // Agent 间通信
  async sendMessage(to, type, payload): Promise<AgentMessage>;
  broadcast(type, payload): void;

  // 生命周期追踪
  protected startTrace(input): void;
  protected finishTrace(output): void;
  setError(error): void;
  getTrace(): AgentTrace;
}
```

### AgentSession（会话编排）

```typescript
class AgentSession {
  readonly bus: AgentBus;
  
  // 独立流程
  async extractProfile(rawText): Promise<{result, traces}>;
  async generateResume(profile, keywords?): Promise<{result, traces}>;
  async analyzeJD(jdText): Promise<{result, traces}>;
  async matchAndAdjust(profile, parsedJD): Promise<{matchResult, adjustedResume?, traces}>;
  
  // 获取所有 Agent 执行轨迹（用于前端可视化）
  getTraces(): AgentTrace[];
}
```

---

## 五、API 接口

### 统一 Agent API：`POST /api/agent`

| action | 用途 | 调用的 Agent | 输入 | 输出 |
|--------|------|-------------|------|------|
| `extract` | 提取经历 | ProfileExtractor | `{rawText}` | `{output, traces}` |
| `generate` | 生成简历 | ResumeWriter → Reviewer | `{profile, keywords}` | `{output, traces}` |
| `analyze_jd` | 分析 JD | JDAnalyzer | `{jdText}` | `{output, traces}` |
| `match_and_adjust` | 匹配并调整 | MatchAnalyzer → ResumeWriter → Reviewer | `{profile, parsedJD}` | `{output: {match, adjustedResume}, traces}` |
| `full_flow` | 全流程（一键） | ProfileExtractor → ResumeWriter → Reviewer（可选 JD 链路） | `{rawText, jdText?}` | `{output, traces}` |

每个响应都包含 `traces: AgentTrace[]`，记录每个 Agent 的输入/输出/工具调用/耗时/状态。

### 向后兼容 API（单 Agent 调用）

- `POST /api/polish` — 单次经历润色（调用 polishExperience 函数，不经过多 Agent 链路）
- `POST /api/parse-jd` — 单次 JD 解析（调用 parseJD 函数）
- `GET/POST /api/profile` — Profile 数据 CRUD

---

## 六、前端可视化

### AgentThinking 面板

在"我的经历"和"岗位优化"页面，点击 AI 按钮后展示实时 Agent 执行面板：

- 每个 Agent 一行，显示：状态图标（思考中/完成/出错）+ Agent 名称 + 耗时
- 点击展开查看：工具调用列表（工具名 + 耗时）+ 输出 JSON 预览
- 支持折叠/展开，方便调试和观察 Agent 协作过程

### AgentChain 组件

横向展示 Agent 调用链：`ProfileExtractor → ResumeWriter → Reviewer`，箭头连接，标注耗时。

---

## 七、启动与配置

### 1. 环境变量

编辑 `.env`：
```
DEEPSEEK_API_KEY=sk-你的deepseek-key
DATABASE_URL=file:./dev.db
```

DeepSeek API Key 申请地址：https://platform.deepseek.com/api_keys

### 2. 初始化数据库

```bash
npm install
npx prisma generate
npx prisma db push
```

### 3. 启动开发服务器

```bash
npm run dev
# 浏览器打开 http://localhost:3000
```

### 4. 使用流程

1. 首页点击 "开始创建简历"
2. 填写基本信息 → 添加工作经历 → 添加技能
3. 在任意经历上点击 "多 Agent 润色"，观察 AgentThinking 面板展示 Agent 协作过程
4. 进入 "简历预览" 查看效果 → 导出 PDF
5. 进入 "岗位优化"，粘贴目标 JD，JDAnalyzer 自动分析岗位要求

---

## 八、AI Prompt 模板

系统内置 4 组 Prompt，分布在 6 个 Agent 和 `prompts.ts` 中：

### 经历改写 Prompt（ProfileExtractor + ResumeWriter 使用）

```
你是一位资深简历顾问和 HR 专家。请将以下原始工作经历改写为专业的简历 bullet points。
要求：
1. 使用 STAR 法则（情境-任务-行动-结果）结构
2. 每个 bullet 以强动作动词开头（主导、设计、构建、优化、驱动、重构、交付）
3. 尽可能量化成果（数字、百分比、规模），原文缺数据的在【】中标注
4. 每条 bullet 不超过 40 个中文字符
5. 避免使用"负责""参与"等弱动词
```

### JD 解析 Prompt（JDAnalyzer 使用）

```
解析以下招聘 JD，提取结构化信息。
返回：title, hardSkills[], softSkills[], keywords[], minYears, 
      responsibilities[], niceToHave[], industryKeywords[], implicitReqs[]
其中 implicitReqs 是 JD 没明说但实际需要的隐性需求。
```

### 匹配分析 Prompt（MatchAnalyzer 使用）

```
对比用户 Profile 和 JD，多维度打分：
- overallScore: 0-100
- skillMatch: {matched[], missing[], score}
- experienceMatch: {strengths[], gaps[], score}
- keywordOverlap: {present[], absent[], percentage}
- adjustmentPlan: [{action, target, instruction}] // 可执行的调整指令
```

### 审查 Prompt（Reviewer 使用）

```
从三个维度审查简历：
- ATS 兼容性（40分）：格式是否标准
- 关键词覆盖（30分）：JD 关键词出现比例
- 内容质量（30分）：STAR 执行度、量化丰富度、动词强度
pass 条件：总分 ≥ 70 且 ATS ≥ 25
```

---

## 九、开发路线

| 阶段 | 状态 | 内容 |
|------|------|------|
| Phase 1 — MVP | ✅ 已完成 | Next.js 14 项目、Profile 表单、AI 润色、简历预览、PDF 导出 |
| Phase 2 — 多 Agent 架构 | ✅ 已完成 | 6 Agent + Orchestrator + AgentBus + AgentSession + 前端可视化 |
| Phase 3 — 岗位优化 | ✅ 已完成 | JD 解析、匹配分析、定向调整、Reviewer 审查闭环 |
| Phase 4 — 量化看板 | 🔲 待开发 | 投递追踪、数据看板、转化漏斗、简历版本效果对比 |
| Phase 5 — 增强 | 🔲 待开发 | 文件上传解析、多模板、多语言、LinkedIn 导入 |
