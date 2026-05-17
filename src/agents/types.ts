// ---- Agent identity ----

export interface AgentIdentity {
  name: string;
  role: string;       // 一句话职责描述，Orchestrator 用于决策
  description: string; // 详细能力描述
}

// ---- Agent communication ----

export type AgentMessageType = "request" | "response" | "review" | "revision" | "delegate" | "report";

export interface AgentMessage {
  id: string;
  from: string;
  to: string;
  type: AgentMessageType;
  payload: unknown;
  timestamp: number;
  // For review-type messages
  approved?: boolean;
  issues?: string[];
}

// ---- Task types ----

export type TaskType = "extract_profile" | "write_resume" | "analyze_jd" | "match_analyze" | "review" | "generate_summary";

export interface AgentTask {
  id: string;
  type: TaskType;
  input: unknown;
  context?: Record<string, unknown>;
}

export interface AgentResult {
  taskId: string;
  agentName: string;
  output: unknown;
  tokensUsed?: number;
  durationMs: number;
}

// ---- Agent execution trace (for frontend visualization) ----

export type AgentStatus = "idle" | "thinking" | "calling_tool" | "done" | "error";

export interface AgentTrace {
  agentName: string;
  role: string;
  status: AgentStatus;
  input: unknown;
  output: unknown | null;
  error: string | null;
  startedAt: number;
  finishedAt: number | null;
  toolCalls: ToolCallTrace[];
}

export interface ToolCallTrace {
  toolName: string;
  input: unknown;
  output: unknown | null;
  startedAt: number;
  finishedAt: number | null;
}

// ---- Tool definitions (DeepSeek function calling compatible) ----

export interface Tool {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

// ---- Profile types (shared between agents) ----

export interface StructuredProfile {
  name: string;
  title: string;
  phone: string;
  email: string;
  location: string;
  linkedin: string;
  website: string;
  summary: string;
  experiences: StructuredExperience[];
  educations: StructuredEducation[];
  skills: StructuredSkill[];
}

export interface StructuredExperience {
  id: string;
  company: string;
  title: string;
  startDate: string;
  endDate: string | null;
  current: boolean;
  description: string;
  bullets: string[];
  highlights: string[];
  order: number;
}

export interface StructuredEducation {
  id: string;
  school: string;
  degree: string;
  major: string;
  startDate: string;
  endDate: string | null;
  current: boolean;
  order: number;
}

export interface StructuredSkill {
  id: string;
  name: string;
  level: "beginner" | "intermediate" | "advanced" | "expert";
  category: string;
}

// ---- JD types ----

export interface ParsedJD {
  title: string;
  company: string;
  hardSkills: string[];
  softSkills: string[];
  keywords: string[];
  minYears: number | null;
  responsibilities: string[];
  niceToHave: string[];
  industryKeywords: string[];
  implicitReqs: string[];  // 隐性需求（JD 没说但实际需要的）
}

// ---- Match types ----

export interface MatchResult {
  overallScore: number;
  skillMatch: { matched: string[]; missing: string[]; score: number };
  experienceMatch: { strengths: string[]; gaps: string[]; score: number };
  keywordOverlap: { present: string[]; absent: string[]; percentage: number };
  adjustmentPlan: AdjustmentAction[];
  summary: string;
}

export interface AdjustmentAction {
  action: "reorder" | "rewrite" | "highlight" | "add_summary" | "add_keywords";
  target: string;
  instruction: string;
}

// ---- Reviewer types ----

export interface ReviewResult {
  pass: boolean;
  score: number;
  issues: string[];
  suggestions: string[];
  atsScore: number;
  keywordCoverage: number;
}

// ---- Orchestrator plan ----

export interface OrchestratorPlan {
  intent: string;
  steps: PlanStep[];
}

export interface PlanStep {
  id: string;
  agentName: string;
  task: AgentTask;
  dependsOn: string[];  // IDs of steps that must complete first
}

// ---- Profile extractor specific ----

export interface ExtractionResult {
  entities: {
    companies: string[];
    titles: string[];
    dates: string[];
    skills: string[];
  };
  profile: Partial<StructuredProfile>;
  missingFields: string[];
  followUpQuestions: string[];
  fuzzyDescriptions: Array<{ field: string; current: string }>;
}
