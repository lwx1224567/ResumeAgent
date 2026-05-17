import { Agent } from "./base";
import type { AgentIdentity, AgentTask, AgentResult, Tool, ParsedJD } from "./types";
import { cleanJSON } from "@/lib/ai-client";

export class JDAnalyzerAgent extends Agent {
  static readonly identity: AgentIdentity = {
    name: "JDAnalyzer",
    role: "JD 分析专家 — 解析职位描述，提取结构化要求",
    description:
      "从招聘职位描述中提取硬技能、软技能、行业关键词、职责、年限要求。" +
      "还能推断 JD 中未明确写出但实际需要的隐性需求（如'抗压能力'暗示加班）。",
  };

  readonly identity = JDAnalyzerAgent.identity;

  readonly systemPrompt = `你是 JDAnalyzer，一名资深的招聘 JD 分析师。

你的职责：
1. 从 JD 中提取显性要求（硬技能、软技能、关键词、职责、年限）
2. 推断隐性需求：JD 中未明确写出，但从描述可以推断的实际要求
   例如："适应快速迭代" → 隐性需求：抗压能力、敏捷开发经验
   例如："owner 意识" → 隐性需求：自我驱动、独立负责能力
   例如："从0到1" → 隐性需求：架构设计能力、项目启动经验

输出严格 JSON，不要包含任何其他文字。`;

  readonly tools: Tool[] = [
    {
      name: "extract_skills",
      description: "从 JD 文本提取技能要求",
      parameters: {
        type: "object",
        properties: {
          jdText: { type: "string", description: "完整 JD 文本" },
        },
        required: ["jdText"],
      },
    },
    {
      name: "infer_implicit_reqs",
      description: "推断 JD 中未明说的隐性需求",
      parameters: {
        type: "object",
        properties: {
          jdText: { type: "string", description: "完整 JD 文本" },
          explicitSkills: { type: "array", items: { type: "string" } },
        },
        required: ["jdText"],
      },
    },
  ];

  async execute(task: AgentTask): Promise<AgentResult> {
    const started = Date.now();
    this.startTrace(task.input);

    try {
      const jdText = (task.input as { jdText: string }).jdText;
      if (!jdText) throw new Error("No jdText provided in task input");

      const result = await this.askAI(
        this.systemPrompt,
        `解析以下 JD，返回严格 JSON：

{
  "title": "职位名称",
  "company": "公司名（如未出现填''）",
  "hardSkills": ["硬技能1", "硬技能2"],
  "softSkills": ["软技能1", "软技能2"],
  "keywords": ["关键词1", "关键词2"],
  "minYears": 数字或null,
  "responsibilities": ["职责1", "职责2"],
  "niceToHave": ["加分项1"],
  "industryKeywords": ["行业术语1"],
  "implicitReqs": ["隐性需求1", "隐性需求2"]
}

JD 文本：
${jdText}`,
        { maxTokens: 4096 }
      );

      const output: ParsedJD = JSON.parse(cleanJSON(result));
      this.finishTrace(output);

      return {
        taskId: task.id,
        agentName: this.identity.name,
        output,
        durationMs: Date.now() - started,
      };
    } catch (err) {
      this.setError(err instanceof Error ? err.message : "JD analysis failed");
      throw err;
    }
  }
}
