"use client";

import { ArrowRight } from "lucide-react";
import type { AgentTrace } from "@/agents/types";

interface AgentChainProps {
  traces: AgentTrace[];
}

const AGENT_LABELS: Record<string, string> = {
  ProfileExtractor: "经历提取",
  ResumeWriter: "简历撰写",
  JDAnalyzer: "JD 分析",
  MatchAnalyzer: "匹配分析",
  Reviewer: "质量审查",
  Orchestrator: "协调",
};

const AGENT_BG: Record<string, string> = {
  ProfileExtractor: "bg-blue-50 border-blue-200 text-blue-800",
  ResumeWriter: "bg-purple-50 border-purple-200 text-purple-800",
  JDAnalyzer: "bg-amber-50 border-amber-200 text-amber-800",
  MatchAnalyzer: "bg-green-50 border-green-200 text-green-800",
  Reviewer: "bg-red-50 border-red-200 text-red-800",
  Orchestrator: "bg-slate-100 border-slate-300 text-slate-700",
};

export default function AgentChain({ traces }: AgentChainProps) {
  if (traces.length === 0) return null;

  return (
    <div className="flex items-center justify-center gap-1 flex-wrap py-4">
      {traces.map((trace, i) => (
        <div key={i} className="flex items-center">
          <div
            className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium ${
              AGENT_BG[trace.agentName] || "bg-slate-50 border-slate-200"
            }`}
            title={`${trace.role} — ${
              trace.finishedAt
                ? `${((trace.finishedAt - trace.startedAt) / 1000).toFixed(1)}s`
                : "pending"
            }`}
          >
            <span className="text-lg">
              {trace.status === "done" ? "✓" : trace.status === "error" ? "✗" : "..."}
            </span>
            <span>{AGENT_LABELS[trace.agentName] || trace.agentName}</span>
            {trace.finishedAt && (
              <span className="text-slate-400 tabular-nums">
                {((trace.finishedAt - trace.startedAt) / 1000).toFixed(1)}s
              </span>
            )}
          </div>
          {i < traces.length - 1 && (
            <ArrowRight size={14} className="mx-1 text-slate-300" />
          )}
        </div>
      ))}
    </div>
  );
}
