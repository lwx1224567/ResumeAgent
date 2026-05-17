import { Agent } from "./base";
import type {
  AgentIdentity,
  AgentTask,
  AgentResult,
  Tool,
  MatchResult,
  StructuredProfile,
  ParsedJD,
} from "./types";
import { cleanJSON } from "@/lib/ai-client";

export class MatchAnalyzerAgent extends Agent {
  static readonly identity: AgentIdentity = {
    name: "MatchAnalyzer",
    role: "匹配分析专家 — 对比用户 Profile 与 JD，给出差距报告和调整策略",
    description:
      "多维度对比（技能、经验、关键词），输出整体匹配度评分。" +
      "生成可执行的调整计划。可与 ResumeWriter 通信进行迭代优化。",
  };

  readonly identity = MatchAnalyzerAgent.identity;

  readonly systemPrompt = `你是 MatchAnalyzer，一名专业的简历匹配分析专家。

你的职责：
1. 多维度对比用户 Profile 和 JD 要求：技能匹配、经验匹配、关键词覆盖
2. 给出整体匹配度评分（0-100）
3. 生成具体的可执行调整计划

分析原则：
- 技能匹配：逐条对比硬技能和软技能，已具备 vs 缺失
- 经验匹配：对比年限、行业、职责范围，找出优势和差距
- 关键词覆盖：JD 中高频关键词在简历中的出现率
- 调整计划必须具体、可执行，指明改哪段经历、加什么关键词

输出严格 JSON，不要包含任何其他文字。`;

  readonly tools: Tool[] = [
    {
      name: "compare_skills",
      description: "逐条对比用户的技能和 JD 要求的技能",
      parameters: {
        type: "object",
        properties: {
          userSkills: { type: "array", items: { type: "string" } },
          jdSkills: { type: "array", items: { type: "string" } },
        },
        required: ["userSkills", "jdSkills"],
      },
    },
    {
      name: "score_experience",
      description: "对比工作经验年限和相关性",
      parameters: {
        type: "object",
        properties: {
          userYears: { type: "number", description: "用户总工作年限" },
          jdMinYears: { type: "number", description: "JD 要求最低年限" },
          industryMatch: { type: "boolean", description: "行业是否匹配" },
        },
        required: ["userYears", "jdMinYears"],
      },
    },
  ];

  async execute(task: AgentTask): Promise<AgentResult> {
    const started = Date.now();
    this.startTrace(task.input);

    try {
      const { profile, parsedJD } = task.input as {
        profile: StructuredProfile;
        parsedJD: ParsedJD;
      };

      const profileText = JSON.stringify({
        title: profile.title,
        skills: profile.skills.map((s) => s.name),
        experiences: profile.experiences.map((e) => ({
          title: e.title,
          company: e.company,
          bullets: e.bullets,
          years: e.startDate ? `${e.startDate} - ${e.endDate || "至今"}` : "未知",
        })),
        summary: profile.summary,
      }, null, 2);

      const jdText = JSON.stringify({
        title: parsedJD.title,
        hardSkills: parsedJD.hardSkills,
        softSkills: parsedJD.softSkills,
        keywords: parsedJD.keywords,
        minYears: parsedJD.minYears,
        responsibilities: parsedJD.responsibilities,
        niceToHave: parsedJD.niceToHave,
        implicitReqs: parsedJD.implicitReqs,
      }, null, 2);

      const result = await this.askAI(
        this.systemPrompt,
        `对比以下用户 Profile 和 JD，返回匹配分析结果。

用户 Profile：
${profileText}

JD 解析结果：
${jdText}

返回严格 JSON：
{
  "overallScore": 0-100,
  "skillMatch": { "matched": ["已具备技能"], "missing": ["缺失技能"], "score": 0-100 },
  "experienceMatch": { "strengths": ["经验优势"], "gaps": ["经验差距"], "score": 0-100 },
  "keywordOverlap": { "present": ["已覆盖关键词"], "absent": ["缺失关键词"], "percentage": 0-100 },
  "adjustmentPlan": [
    { "action": "reorder|rewrite|highlight|add_keywords|add_summary", "target": "具体目标段落或技能", "instruction": "具体操作说明" }
  ],
  "summary": "一句话总结匹配情况和关键差距（中文）"
}`,
        { maxTokens: 4096 }
      );

      const output: MatchResult = JSON.parse(cleanJSON(result));
      this.finishTrace(output);

      return {
        taskId: task.id,
        agentName: this.identity.name,
        output,
        durationMs: Date.now() - started,
      };
    } catch (err) {
      this.setError(err instanceof Error ? err.message : "Match analysis failed");
      throw err;
    }
  }
}
