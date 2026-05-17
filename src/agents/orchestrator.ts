import { Agent } from "./base";
import type {
  AgentIdentity,
  AgentTask,
  AgentResult,
  AgentTrace,
  Tool,
  OrchestratorPlan,
  PlanStep,
} from "./types";

export class OrchestratorAgent extends Agent {
  static readonly identity: AgentIdentity = {
    name: "Orchestrator",
    role: "协调调度专家 — 理解用户意图，拆分任务，调度专家 Agent 执行",
    description:
      "接收用户请求，判断意图（创建简历/岗位优化/匹配分析），拆解为子任务，" +
      "按依赖关系调度 ProfileExtractor / ResumeWriter / JDAnalyzer / MatchAnalyzer / Reviewer 执行。" +
      "汇总结果返回给用户。",
  };

  readonly identity = OrchestratorAgent.identity;

  readonly systemPrompt = `你是 Orchestrator，整个多 Agent 简历优化系统的大脑。

你的职责：
1. 理解用户意图：用户在做什么？创建简历？优化简历？分析 JD 匹配？
2. 拆解为子任务：需要哪些专家 Agent？执行顺序是什么？
3. 调度执行：按依赖关系依次或并行调用专家 Agent
4. 汇总结果：收集各 Agent 的输出，整合成对用户友好的最终结果

可调度的专家 Agent：
- ProfileExtractor: 从自由文本提取结构化经历（输入：rawText）
- ResumeWriter: 将结构化经历转化为专业简历（输入：profile + keywords + adjustments）
- JDAnalyzer: 解析 JD 提取结构化要求（输入：jdText）
- MatchAnalyzer: 对比 Profile 和 JD（输入：profile + parsedJD）
- Reviewer: 审查简历质量和 ATS 兼容性（输入：resumeContent + targetJD）

常见流程：
- "帮我写简历" → ProfileExtractor → ResumeWriter → Reviewer
- "分析这个JD" → JDAnalyzer → 直接返回
- "针对这个岗位改简历" → JDAnalyzer → MatchAnalyzer → ResumeWriter(带adjustments) → Reviewer
- "我的简历和这个JD匹配吗" → JDAnalyzer → MatchAnalyzer → 直接返回匹配报告`;

  readonly tools: Tool[] = [
    {
      name: "plan_tasks",
      description: "根据用户意图生成执行计划",
      parameters: {
        type: "object",
        properties: {
          userIntent: { type: "string", description: "用户自然语言请求" },
          context: { type: "object", description: "已有数据上下文（如已有Profile）" },
        },
        required: ["userIntent"],
      },
    },
    {
      name: "delegate",
      description: "将子任务委托给指定的专家 Agent",
      parameters: {
        type: "object",
        properties: {
          agentName: {
            type: "string",
            description: "目标 Agent 名称",
            enum: ["ProfileExtractor", "ResumeWriter", "JDAnalyzer", "MatchAnalyzer", "Reviewer"],
          },
          taskType: { type: "string", description: "任务类型" },
          input: { type: "object", description: "任务的输入数据" },
        },
        required: ["agentName", "taskType", "input"],
      },
    },
  ];

  // Plan a flow without executing
  async plan(userIntent: string, context?: Record<string, unknown>): Promise<OrchestratorPlan> {
    // Rule-based planning (fast, no AI call needed)
    const intent = this.classifyIntent(userIntent);

    let steps: PlanStep[];
    switch (intent) {
      case "create_resume":
        steps = [
          this.makeStep("1", "ProfileExtractor", "extract_profile", { rawText: userIntent }),
          this.makeStep("2", "ResumeWriter", "write_resume", { mode: "generate" }, ["1"]),
          this.makeStep("3", "Reviewer", "review", { revisionCount: 0 }, ["2"]),
        ];
        break;
      case "analyze_jd_only":
        steps = [
          this.makeStep("1", "JDAnalyzer", "analyze_jd", { jdText: userIntent }),
        ];
        break;
      case "optimize_for_job": {
        const hasProfile = context?.hasProfile as boolean;
        const hasJDText = context?.hasJDText as boolean;
        if (hasProfile && hasJDText) {
          steps = [
            this.makeStep("1", "JDAnalyzer", "analyze_jd", { jdText: context?.jdText as string || "" }),
            this.makeStep("2", "MatchAnalyzer", "match_analyze", { profile: context?.profile, parsedJD: null }, ["1"]),
            this.makeStep("3", "ResumeWriter", "write_resume", { mode: "generate", adjustments: null }, ["2"]),
            this.makeStep("4", "Reviewer", "review", { revisionCount: 0 }, ["3"]),
          ];
        } else if (hasProfile) {
          steps = [
            this.makeStep("1", "JDAnalyzer", "analyze_jd", { jdText: userIntent }),
            this.makeStep("2", "MatchAnalyzer", "match_analyze", {}, ["1"]),
          ];
        } else {
          steps = [
            this.makeStep("1", "ProfileExtractor", "extract_profile", { rawText: userIntent }),
            this.makeStep("2", "JDAnalyzer", "analyze_jd", { jdText: userIntent }, ["1"]),
          ];
        }
        break;
      }
      case "match_only":
        steps = [
          this.makeStep("1", "JDAnalyzer", "analyze_jd", { jdText: userIntent }),
          this.makeStep("2", "MatchAnalyzer", "match_analyze", {}, ["1"]),
        ];
        break;
      default:
        steps = [
          this.makeStep("1", "ProfileExtractor", "extract_profile", { rawText: userIntent }),
          this.makeStep("2", "ResumeWriter", "write_resume", { mode: "generate" }, ["1"]),
          this.makeStep("3", "Reviewer", "review", { revisionCount: 0 }, ["2"]),
        ];
    }

    return { intent, steps };
  }

  private classifyIntent(input: string): string {
    const lower = input.toLowerCase();
    if (/优化|针对.*岗位|根据.*jd|按.*要求.*改|定向.*优化/.test(lower)) return "optimize_for_job";
    if (/匹配|对比|差距|符合|适合|match/.test(lower)) return "match_only";
    if (/分析|解析|jd|职位描述|岗位要求/.test(lower)) return "analyze_jd_only";
    if (/写|生成|创建|帮我|简历/.test(lower)) return "create_resume";
    return "create_resume";
  }

  private makeStep(
    id: string,
    agentName: string,
    taskType: string,
    input: unknown,
    dependsOn: string[] = []
  ): PlanStep {
    return {
      id,
      agentName,
      task: {
        id: `task-${id}`,
        type: taskType as AgentTask["type"],
        input,
      },
      dependsOn,
    };
  }

  async execute(task: AgentTask): Promise<AgentResult> {
    const started = Date.now();
    this.startTrace(task.input);

    try {
      const { userIntent, context } = task.input as {
        userIntent: string;
        context?: Record<string, unknown>;
      };

      const plan = await this.plan(userIntent, context);

      // Execute all steps by sending messages to each agent
      // The AgentBus handles execution order and dependency injection
      const results: Record<string, unknown> = {};
      const traces: AgentTrace[] = [];

      for (const step of plan.steps) {
        // Inject context from previous results
        const enrichedInput = {
          ...(step.task.input as Record<string, unknown>),
          previousResults: results,
          planContext: context,
        };

        // Send the task to the target agent via the bus
        const reply = await this.sendMessage(
          step.agentName,
          "delegate",
          {
            taskId: step.task.id,
            taskType: step.task.type,
            input: enrichedInput,
          }
        );

        const agentResult = reply.payload as AgentResult | undefined;
        if (agentResult) {
          results[step.agentName] = agentResult.output;
          traces.push({
            agentName: step.agentName,
            role: step.agentName,
            status: "done",
            input: enrichedInput,
            output: agentResult.output,
            error: null,
            startedAt: Date.now(),
            finishedAt: Date.now(),
            toolCalls: [],
          });
        }
      }

      const output = {
        intent: plan.intent,
        results,
        trace: traces,
      };

      this.finishTrace(output);

      return {
        taskId: task.id,
        agentName: this.identity.name,
        output,
        durationMs: Date.now() - started,
      };
    } catch (err) {
      this.setError(err instanceof Error ? err.message : "Orchestration failed");
      throw err;
    }
  }
}
