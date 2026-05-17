import { Agent } from "./base";
import type {
  AgentIdentity,
  AgentTask,
  AgentResult,
  Tool,
  StructuredProfile,
  StructuredExperience,
} from "./types";
import { cleanJSON } from "@/lib/ai-client";

export class ResumeWriterAgent extends Agent {
  static readonly identity: AgentIdentity = {
    name: "ResumeWriter",
    role: "简历撰写专家 — 将结构化经历转化为专业简历",
    description:
      "使用 STAR 法则重写经历，量化增强，强动词替换，生成个人总结。" +
      "可接收 Reviewer 的修改意见进行二次修订。",
  };

  readonly identity = ResumeWriterAgent.identity;

  readonly systemPrompt = `你是 ResumeWriter，一名拥有 10 年经验的顶级简历顾问。

你的核心技能：
1. STAR 法则改写：将平淡的描述转化为 Situation → Task → Action → Result 结构
2. 量化增强：从描述中挖掘或标注可量化的成果
3. 动词替换：用强动作动词（主导、设计、构建、优化、驱动、重构、交付）替换弱动词（负责、参与）
4. 个人总结撰写：2-3 句，职业定位 + 核心成就

输出格式：严格 JSON，不要包含任何其他文字。

改写原则：
- 每条 bullet 不超过 40 个中文字符
- 突出候选人的主动性，不是"被安排做了X"而是"主导了X"
- 如果输入中有模糊描述，在【】中标出需要补充的数据
- 岗位关键词自然融入，不堆砌`;

  readonly tools: Tool[] = [
    {
      name: "to_star_format",
      description: "将一条经历用 STAR 法则转换为 bullet points",
      parameters: {
        type: "object",
        properties: {
          experience: { type: "object", description: "StructuredExperience 对象" },
          keywords: { type: "array", items: { type: "string" }, description: "目标岗位关键词" },
        },
        required: ["experience"],
      },
    },
    {
      name: "quantify",
      description: "为经历描述添加量化表达，标注缺失数据",
      parameters: {
        type: "object",
        properties: {
          bullet: { type: "string", description: "待量化的 bullet point" },
        },
        required: ["bullet"],
      },
    },
    {
      name: "replace_weak_verbs",
      description: "将 bullet point 中的弱动词替换为强动作动词",
      parameters: {
        type: "object",
        properties: {
          bullet: { type: "string", description: "待优化的 bullet point" },
        },
        required: ["bullet"],
      },
    },
  ];

  async execute(task: AgentTask): Promise<AgentResult> {
    const started = Date.now();
    this.startTrace(task.input);

    try {
      const mode = (task.input as Record<string, unknown>).mode as string || "generate";

      if (mode === "revise") {
        // Revision mode — handle Reviewer feedback
        return this.handleRevision(task, started);
      }

      // Generation mode — generate resume from profile
      const payload = task.input as {
        profile: StructuredProfile;
        targetKeywords?: string[];
        adjustments?: Array<{ action: string; target: string; instruction: string }>;
      };

      const profile = payload.profile;
      const keywords = payload.targetKeywords || [];
      const adjustments = payload.adjustments || [];

      const profileText = JSON.stringify(profile, null, 2);
      const adjustmentsText = adjustments.length > 0
        ? `\n调整指令：\n${adjustments.map(a => `- [${a.action}] ${a.target}: ${a.instruction}`).join("\n")}`
        : "";

      const result = await this.askAI(
        this.systemPrompt,
        `请将以下结构化 Profile 转换为专业简历内容。${adjustmentsText}

目标岗位关键词（用于措辞优化）：${keywords.join("、") || "通用"}

对于每段经历，生成：
- bullets: STAR 法则改写的 bullet points（数组）
- highlights: 量化亮点标签（数组）

Profile：
${profileText}

返回严格 JSON：
{
  "summary": "2-3句个人总结",
  "experiences": [
    { "id": "经历ID", "bullets": ["bullet1", "bullet2"], "highlights": ["亮点1"] }
  ]
}`,
        { maxTokens: 4096 }
      );

      const output = JSON.parse(cleanJSON(result));
      this.finishTrace(output);

      return {
        taskId: task.id,
        agentName: this.identity.name,
        output,
        durationMs: Date.now() - started,
      };
    } catch (err) {
      this.setError(err instanceof Error ? err.message : "Resume writing failed");
      throw err;
    }
  }

  private async handleRevision(task: AgentTask, started: number): Promise<AgentResult> {
    const payload = task.input as {
      previousOutput: Record<string, unknown>;
      reviewerIssues: string[];
      reviewerSuggestions: string[];
    };

    const result = await this.askAI(
      this.systemPrompt,
      `Reviewer 审查了你上一版的简历，发现以下问题：

问题：
${payload.reviewerIssues.map((i: string, idx: number) => `${idx + 1}. ${i}`).join("\n")}

修改建议：
${payload.reviewerSuggestions.map((s: string, idx: number) => `${idx + 1}. ${s}`).join("\n")}

请根据以上反馈修改简历内容。返回与原始格式相同的 JSON。

原始内容：
${JSON.stringify(payload.previousOutput, null, 2)}`,
      { maxTokens: 4096 }
    );

    const output = JSON.parse(cleanJSON(result));
    this.finishTrace(output);

    return {
      taskId: task.id,
      agentName: this.identity.name,
      output,
      durationMs: Date.now() - started,
    };
  }
}
