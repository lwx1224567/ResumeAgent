# ResumeAgent

多 Agent 协作的 AI 简历优化系统。输入原始经历，6 个专家 Agent 自动协作完成解析、撰写、匹配分析和质量审查，输出专业简历。

## 快速开始

```bash
# 1. 安装依赖
npm install

# 2. 初始化数据库
npx prisma generate
npx prisma db push

# 3. 配置 API Key
# 编辑 .env，填入 DeepSeek API Key（申请地址：https://platform.deepseek.com/api_keys）
# DEEPSEEK_API_KEY=sk-你的key

# 4. 启动
npm run dev
```

浏览器打开 **http://localhost:3000**。

## 使用流程

1. **首页** → 点击「开始创建简历」
2. **我的经历** → 填写基本信息 → 添加工作经历 → 添加技能
3. 在任意经历上点击「多 Agent 润色」，观察 Agent 协作过程
4. **简历预览** → 查看效果 → 导出 PDF
5. **岗位优化** → 粘贴目标 JD → JDAnalyzer 自动分析岗位要求

## 项目结构

```
src/
├── agents/          # 多 Agent 系统（6 Agent + AgentBus + AgentSession）
├── app/
│   ├── page.tsx     # 首页
│   ├── profile/     # 经历输入（三步表单）
│   ├── resume/      # 简历预览 + PDF 导出
│   ├── jobs/        # 岗位优化（JD 分析）
│   └── api/agent/   # 统一 Agent API
├── components/      # UI 组件（含 Agent 可视化面板）
├── lib/             # AI 客户端、DB、工具函数
└── store/           # Zustand 状态管理
```

## 技术栈

| 层级 | 技术 |
|------|------|
| 框架 | Next.js 14 + TypeScript + Tailwind CSS |
| AI | DeepSeek API (deepseek-chat) |
| 数据库 | SQLite + Prisma |
| 状态 | Zustand |
| PDF | html2canvas + jsPDF |

详细架构见 [PROMPT.md](./PROMPT.md)。
