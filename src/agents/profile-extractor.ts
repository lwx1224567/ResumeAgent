import { Agent } from "./base";
import type { AgentIdentity, AgentTask, AgentResult, Tool, ToolCall, ExtractionResult } from "./types";
import { cleanJSON } from "@/lib/ai-client";

export class ProfileExtractorAgent extends Agent {
  static readonly identity: AgentIdentity = {
    name: "ProfileExtractor",
    role: "经历提取专家 — 从自由文本中抽取结构化个人信息",
    description:
      "解析用户输入的任意格式个人经历文本，提取姓名、职位、公司、时间、技能等实体。" +
      "识别模糊描述（如'提升了效率'）并生成追问。输出结构化 Profile JSON。",
  };

  readonly identity = ProfileExtractorAgent.identity;

  readonly systemPrompt = `你是 ProfileExtractor，一名专业的简历经历提取专家。

你的职责：
1. 从用户提供的自由文本中提取结构化的个人经历信息
2. 识别模糊、缺乏量化的描述，生成具体的追问
3. 输出严格的结构化 JSON

规则：
- 公司名、职位名必须精确匹配原文
- 日期格式统一为 YYYY-MM，无法确定填 null
- 技能从描述中推断，列出名称即可
- 模糊描述检测：如果描述含"提升了""优化了""改进了"但没有具体数字/百分比，标记为 fuzzy
- 追问要具体、友好，引导用户给出可量化的数据`;

  readonly tools: Tool[] = [
    {
      name: "extract_entities",
      description: "从文本中提取公司、职位、日期、技能等实体",
      parameters: {
        type: "object",
        properties: {
          text: { type: "string", description: "用户输入的经历文本" },
        },
        required: ["text"],
      },
    },
    {
      name: "detect_fuzzy",
      description: "检测模糊描述，返回缺失量化数据的字段列表",
      parameters: {
        type: "object",
        properties: {
          descriptions: {
            type: "array",
            items: { type: "string" },
            description: "所有经历描述文本的数组",
          },
        },
        required: ["descriptions"],
      },
    },
  ];

  async execute(task: AgentTask): Promise<AgentResult> {
    const started = Date.now();
    this.startTrace(task.input);

    try {
      const rawText = (task.input as { rawText: string }).rawText;
      if (!rawText) throw new Error("No rawText provided in task input");

      // Call AI for entity extraction
      const extractionJson = await this.askAI(
        this.systemPrompt,
        `请从以下文本中提取结构化的个人经历信息。返回严格 JSON：

{
  "entities": {
    "companies": ["公司名列表"],
    "titles": ["职位列表"],
    "dates": ["日期列表"],
    "skills": ["技能列表"]
  },
  "profile": {
    "name": "姓名（如果出现）或null",
    "title": "当前职位",
    "experiences": [
      { "company": "", "title": "", "startDate": "YYYY-MM或null", "endDate": "YYYY-MM或null", "current": false, "description": "" }
    ],
    "skills": [{ "name": "", "level": "intermediate", "category": "other" }]
  },
  "missingFields": ["缺失的关键字段"],
  "followUpQuestions": ["具体追问文本"],
  "fuzzyDescriptions": [{ "field": "描述位置", "current": "当前模糊文本" }]
}

文本：
${rawText}`,
        { maxTokens: 4096 }
      );

      const parsed: ExtractionResult = JSON.parse(cleanJSON(extractionJson));

      this.finishTrace(parsed);
      return {
        taskId: task.id,
        agentName: this.identity.name,
        output: parsed,
        durationMs: Date.now() - started,
      };
    } catch (err) {
      this.setError(err instanceof Error ? err.message : "Profile extraction failed");
      throw err;
    }
  }
}
