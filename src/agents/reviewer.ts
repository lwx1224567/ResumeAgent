import { Agent } from "./base";
import type { AgentIdentity, AgentTask, AgentResult, Tool, ReviewResult } from "./types";
import { cleanJSON } from "@/lib/ai-client";

export class ReviewerAgent extends Agent {
  static readonly identity: AgentIdentity = {
    name: "Reviewer",
    role: "简历审查专家 — 独立审核简历质量，拥有否决权",
    description:
      "从 ATS 兼容性、关键词覆盖率、内容质量三个维度审查简历。" +
      "对不合格内容可退回 ResumeWriter 重做，最多退回 3 次。",
  };

  readonly identity = ReviewerAgent.identity;

  readonly systemPrompt = `你是 Reviewer，一名严格的简历质量审查专家。

你的职责：
1. 独立审查简历，不偏袒任何一方
2. 从三个维度评分：ATS 兼容性、关键词覆盖率、内容质量
3. 发现问题时给出具体、可执行的修改建议
4. 严重问题可以否决（pass=false），要求退回重做

审查标准：
- ATS 兼容性（40分）：格式是否标准、关键词是否自然分布、有无图片/表格
- 关键词覆盖（30分）：JD 要求的关键词在简历中的出现比例
- 内容质量（30分）：STAR 法则执行程度、量化数据丰富度、动词强度、语句流畅度

pass 条件：总分 ≥ 70 且 ATS 分数 ≥ 25

输出严格 JSON，不要包含任何其他文字。`;

  // Reviewer has 3 review attempts built-in
  private maxRevisions = 3;

  readonly tools: Tool[] = [
    {
      name: "check_ats",
      description: "检查简历的 ATS（Applicant Tracking System）兼容性",
      parameters: {
        type: "object",
        properties: {
          resumeContent: { type: "object", description: "简历内容对象" },
        },
        required: ["resumeContent"],
      },
    },
    {
      name: "verify_keywords",
      description: "验证目标关键词在简历中的覆盖情况",
      parameters: {
        type: "object",
        properties: {
          resumeText: { type: "string", description: "简历完整文本" },
          targetKeywords: { type: "array", items: { type: "string" } },
        },
        required: ["resumeText", "targetKeywords"],
      },
    },
  ];

  async execute(task: AgentTask): Promise<AgentResult> {
    const started = Date.now();
    this.startTrace(task.input);

    try {
      const { resumeContent, targetJD, revisionCount = 0 } = task.input as {
        resumeContent: Record<string, unknown>;
        targetJD?: { keywords: string[]; title: string };
        revisionCount?: number;
      };

      // If we've already revised too many times, force pass
      if (revisionCount >= this.maxRevisions) {
        const forcedPass: ReviewResult = {
          pass: true,
          score: 65,
          issues: [],
          suggestions: ["已达到最大修订次数，建议手动检查"],
          atsScore: 20,
          keywordCoverage: 60,
        };
        this.finishTrace(forcedPass);
        return {
          taskId: task.id,
          agentName: this.identity.name,
          output: forcedPass,
          durationMs: Date.now() - started,
        };
      }

      const keywordsText = targetJD?.keywords?.join(", ") || "无";

      const result = await this.askAI(
        this.systemPrompt,
        `请审查以下简历内容，从 ATS 兼容性、关键词覆盖率、内容质量三个维度评分。

目标岗位：${targetJD?.title || "通用"}
目标关键词：${keywordsText}
当前修订次数：${revisionCount}

返回严格 JSON：
{
  "pass": true/false,
  "score": 0-100,
  "issues": ["问题1", "问题2"],
  "suggestions": ["改进建议1", "改进建议2"],
  "atsScore": 0-40,
  "keywordCoverage": 0-100
}

简历内容：
${JSON.stringify(resumeContent, null, 2)}`,
        { maxTokens: 2048 }
      );

      const output: ReviewResult = JSON.parse(cleanJSON(result));
      this.finishTrace(output);

      return {
        taskId: task.id,
        agentName: this.identity.name,
        output,
        durationMs: Date.now() - started,
      };
    } catch (err) {
      this.setError(err instanceof Error ? err.message : "Review failed");
      throw err;
    }
  }
}
