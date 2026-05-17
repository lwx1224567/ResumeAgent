import { AgentBus, AgentRegistry } from "./base";
import { OrchestratorAgent } from "./orchestrator";
import { ProfileExtractorAgent } from "./profile-extractor";
import { ResumeWriterAgent } from "./resume-writer";
import { JDAnalyzerAgent } from "./jd-analyzer";
import { MatchAnalyzerAgent } from "./match-analyzer";
import { ReviewerAgent } from "./reviewer";
import type {
  AgentTrace,
  AgentMessage,
  AgentResult,
  StructuredProfile,
  ParsedJD,
} from "./types";

// ---- Singleton session factory ----

export function createAgentSession(): AgentSession {
  const registry = new AgentRegistry();

  // Register all agent types via static identity (class fields aren't on prototype)
  registry.register(ProfileExtractorAgent.identity, () => new ProfileExtractorAgent());
  registry.register(ResumeWriterAgent.identity, () => new ResumeWriterAgent());
  registry.register(JDAnalyzerAgent.identity, () => new JDAnalyzerAgent());
  registry.register(MatchAnalyzerAgent.identity, () => new MatchAnalyzerAgent());
  registry.register(ReviewerAgent.identity, () => new ReviewerAgent());
  registry.register(OrchestratorAgent.identity, () => new OrchestratorAgent());

  return new AgentSession(registry);
}

// ---- AgentSession: Manages a complete multi-agent interaction ----

export class AgentSession {
  readonly bus: AgentBus;
  private registry: AgentRegistry;
  private orchestrator: OrchestratorAgent | null = null;
  private profileExtractor: ProfileExtractorAgent | null = null;
  private resumeWriter: ResumeWriterAgent | null = null;
  private jdAnalyzer: JDAnalyzerAgent | null = null;
  private matchAnalyzer: MatchAnalyzerAgent | null = null;
  private reviewer: ReviewerAgent | null = null;
  private traces: AgentTrace[] = [];

  // Shared context that persists across agent calls within a session
  private sharedContext: Record<string, unknown> = {};
  private revisionCount = 0;

  constructor(registry: AgentRegistry) {
    this.registry = registry;
    this.bus = new AgentBus();
  }

  // Initialize all agents and wire them up
  private initAgents(): void {
    this.orchestrator = new OrchestratorAgent();
    this.profileExtractor = new ProfileExtractorAgent();
    this.resumeWriter = new ResumeWriterAgent();
    this.jdAnalyzer = new JDAnalyzerAgent();
    this.matchAnalyzer = new MatchAnalyzerAgent();
    this.reviewer = new ReviewerAgent();

    // Register all agents on the bus
    this.bus.register(this.orchestrator);
    this.bus.register(this.profileExtractor);
    this.bus.register(this.resumeWriter);
    this.bus.register(this.jdAnalyzer);
    this.bus.register(this.matchAnalyzer);
    this.bus.register(this.reviewer);

    // Wire up message handlers so agents can communicate
    this.bus.onMessage("ProfileExtractor", async (msg) => this.handleDelegate(msg));
    this.bus.onMessage("ResumeWriter", async (msg) => this.handleDelegate(msg));
    this.bus.onMessage("JDAnalyzer", async (msg) => this.handleDelegate(msg));
    this.bus.onMessage("MatchAnalyzer", async (msg) => this.handleDelegate(msg));
    this.bus.onMessage("Reviewer", async (msg) => this.handleDelegate(msg));
    this.bus.onMessage("Orchestrator", async (msg) => this.handleDelegate(msg));
  }

  private async handleDelegate(msg: AgentMessage): Promise<AgentMessage> {
    const agent = this.bus.getAgent(msg.to);
    if (!agent) {
      throw new Error(`Agent ${msg.to} not found`);
    }

    const payload = msg.payload as {
      taskId: string;
      taskType: string;
      input: unknown;
    };

    // Inject shared context
    const enrichedInput = {
      ...(payload.input as Record<string, unknown> || {}),
      sessionContext: this.sharedContext,
    };

    const task = {
      id: payload.taskId,
      type: payload.taskType as AgentResult["taskId"] extends string ? "extract_profile" : "extract_profile",
      input: enrichedInput,
    };

    // Type assertion to satisfy the compiler
    const result = await agent.execute(task as unknown as import("./types").AgentTask);
    this.traces.push(agent.getTrace());

    // Auto-store results in shared context
    this.sharedContext[msg.to] = result.output;

    return {
      id: crypto.randomUUID(),
      from: msg.to,
      to: msg.from,
      type: "response",
      payload: result,
      timestamp: Date.now(),
    };
  }

  // ---- Public API: run different flows ----

  async extractProfile(rawText: string): Promise<{
    result: AgentResult;
    traces: AgentTrace[];
  }> {
    this.initAgents();
    const result = await this.profileExtractor!.execute({
      id: crypto.randomUUID(),
      type: "extract_profile",
      input: { rawText },
    });
    this.traces.push(this.profileExtractor!.getTrace());
    this.sharedContext["ProfileExtractor"] = result.output;
    return { result, traces: [...this.traces] };
  }

  async generateResume(
    profile: StructuredProfile,
    targetKeywords?: string[]
  ): Promise<{ result: AgentResult; traces: AgentTrace[] }> {
    this.initAgents();
    const result = await this.resumeWriter!.execute({
      id: crypto.randomUUID(),
      type: "write_resume",
      input: { mode: "generate", profile, targetKeywords: targetKeywords || [] },
    });
    this.traces.push(this.resumeWriter!.getTrace());
    this.sharedContext["ResumeWriter"] = result.output;

    // Auto-review after generation
    const reviewResult = await this.reviewer!.execute({
      id: crypto.randomUUID(),
      type: "review",
      input: {
        resumeContent: result.output as Record<string, unknown>,
        targetJD: targetKeywords ? { keywords: targetKeywords, title: "" } : undefined,
        revisionCount: this.revisionCount,
      },
    });
    this.traces.push(this.reviewer!.getTrace());

    const reviewOutput = reviewResult.output as { pass: boolean; score: number; issues: string[]; suggestions: string[] };

    // If reviewer rejects, loop back to ResumeWriter for revision
    if (!reviewOutput.pass && this.revisionCount < 3) {
      this.revisionCount++;
      const reviseResult = await this.resumeWriter!.execute({
        id: crypto.randomUUID(),
        type: "write_resume",
        input: {
          mode: "revise",
          previousOutput: result.output,
          reviewerIssues: reviewOutput.issues,
          reviewerSuggestions: reviewOutput.suggestions,
        },
      });
      this.traces.push(this.resumeWriter!.getTrace());
      return { result: reviseResult, traces: [...this.traces] };
    }

    return { result, traces: [...this.traces] };
  }

  async analyzeJD(jdText: string): Promise<{
    result: AgentResult;
    traces: AgentTrace[];
  }> {
    this.initAgents();
    const result = await this.jdAnalyzer!.execute({
      id: crypto.randomUUID(),
      type: "analyze_jd",
      input: { jdText },
    });
    this.traces.push(this.jdAnalyzer!.getTrace());
    this.sharedContext["JDAnalyzer"] = result.output;
    return { result, traces: [...this.traces] };
  }

  async matchAndAdjust(
    profile: StructuredProfile,
    parsedJD: ParsedJD
  ): Promise<{
    matchResult: AgentResult;
    adjustedResume?: AgentResult;
    traces: AgentTrace[];
  }> {
    this.initAgents();

    // Step 1: Match analysis
    const matchResult = await this.matchAnalyzer!.execute({
      id: crypto.randomUUID(),
      type: "match_analyze",
      input: { profile, parsedJD },
    });
    this.traces.push(this.matchAnalyzer!.getTrace());

    const matchOutput = matchResult.output as {
      adjustmentPlan: Array<{ action: string; target: string; instruction: string }>;
      overallScore: number;
      keywordOverlap: { present: string[]; absent: string[] };
    };

    // Step 2: Generate adjusted resume using the adjustment plan
    const adjustedResume = await this.resumeWriter!.execute({
      id: crypto.randomUUID(),
      type: "write_resume",
      input: {
        mode: "generate",
        profile,
        targetKeywords: [
          ...parsedJD.keywords,
          ...parsedJD.hardSkills,
          ...parsedJD.softSkills,
        ],
        adjustments: matchOutput.adjustmentPlan,
      },
    });
    this.traces.push(this.resumeWriter!.getTrace());

    // Step 3: Reviewer validates
    const reviewResult = await this.reviewer!.execute({
      id: crypto.randomUUID(),
      type: "review",
      input: {
        resumeContent: adjustedResume.output as Record<string, unknown>,
        targetJD: { keywords: parsedJD.keywords, title: parsedJD.title },
        revisionCount: 0,
      },
    });
    this.traces.push(this.reviewer!.getTrace());

    const reviewOutput = reviewResult.output as { pass: boolean };

    // If not passed, attempt revision
    if (!reviewOutput.pass && this.revisionCount < 3) {
      this.revisionCount++;
      const revised = await this.resumeWriter!.execute({
        id: crypto.randomUUID(),
        type: "write_resume",
        input: {
          mode: "revise",
          previousOutput: adjustedResume.output,
          reviewerIssues: (reviewResult.output as { issues: string[] }).issues,
          reviewerSuggestions: (reviewResult.output as { suggestions: string[] }).suggestions,
        },
      });
      this.traces.push(this.resumeWriter!.getTrace());
      return { matchResult, adjustedResume: revised, traces: [...this.traces] };
    }

    return { matchResult, adjustedResume, traces: [...this.traces] };
  }

  getTraces(): AgentTrace[] {
    return [...this.traces];
  }

  getSharedContext(): Record<string, unknown> {
    return { ...this.sharedContext };
  }

  reset(): void {
    this.revisionCount = 0;
    this.traces = [];
    this.sharedContext = {};
  }
}
