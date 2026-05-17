"use client";

import { Loader2, CheckCircle2, XCircle, Clock, ChevronDown, ChevronUp } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { AgentTrace, AgentStatus } from "@/agents/types";

interface AgentThinkingProps {
  traces: AgentTrace[];
  isRunning: boolean;
}

const STATUS_ICONS: Record<AgentStatus, ReactNode> = {
  idle: <Clock size={14} className="text-slate-300" />,
  thinking: <Loader2 size={14} className="animate-spin text-primary-500" />,
  calling_tool: <Loader2 size={14} className="animate-spin text-amber-500" />,
  done: <CheckCircle2 size={14} className="text-green-500" />,
  error: <XCircle size={14} className="text-red-500" />,
};

const STATUS_LABELS: Record<AgentStatus, string> = {
  idle: "等待中",
  thinking: "思考中",
  calling_tool: "调用工具",
  done: "完成",
  error: "出错",
};

const AGENT_LABELS: Record<string, string> = {
  ProfileExtractor: "经历提取",
  ResumeWriter: "简历撰写",
  JDAnalyzer: "JD 分析",
  MatchAnalyzer: "匹配分析",
  Reviewer: "质量审查",
  Orchestrator: "协调调度",
};

const AGENT_COLORS: Record<string, string> = {
  ProfileExtractor: "border-l-blue-500",
  ResumeWriter: "border-l-purple-500",
  JDAnalyzer: "border-l-amber-500",
  MatchAnalyzer: "border-l-green-500",
  Reviewer: "border-l-red-500",
  Orchestrator: "border-l-slate-500",
};

export default function AgentThinking({ traces, isRunning }: AgentThinkingProps) {
  const [expanded, setExpanded] = useState<string | null>(null);

  if (traces.length === 0 && !isRunning) return null;

  return (
    <div className="card mb-6">
      <div className="flex items-center gap-2 mb-4">
        <div className="flex items-center gap-2">
          {isRunning ? (
            <Loader2 size={16} className="animate-spin text-primary-500" />
          ) : (
            <CheckCircle2 size={16} className="text-green-500" />
          )}
          <h3 className="font-semibold text-slate-900 text-sm">
            {isRunning ? "Agent 协作中..." : "Agent 执行轨迹"}
          </h3>
        </div>
        <span className="text-xs text-slate-400 ml-auto">
          {traces.length} 个 Agent 参与
        </span>
      </div>

      <div className="space-y-2">
        {traces.map((trace, i) => {
          const statusColor =
            trace.status === "error"
              ? "bg-red-50"
              : trace.status === "done"
              ? "bg-slate-50"
              : "bg-white";
          const statusBadge =
            trace.status === "done"
              ? "bg-green-100 text-green-700"
              : trace.status === "error"
              ? "bg-red-100 text-red-700"
              : trace.status === "thinking"
              ? "bg-blue-100 text-blue-700"
              : "bg-slate-100 text-slate-500";

          return (
          <div key={i}>
            <button
              onClick={() => setExpanded(expanded === trace.agentName ? null : trace.agentName)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg border-l-4
                ${AGENT_COLORS[trace.agentName] || "border-l-slate-300"}
                ${statusColor}
                hover:bg-slate-100 transition-colors text-left`}
            >
              <span className="shrink-0">{STATUS_ICONS[trace.status]}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-800">
                    {AGENT_LABELS[trace.agentName] || trace.agentName}
                  </span>
                  <span className="text-xs text-slate-400">{trace.role}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`text-xs px-2 py-0.5 rounded-full ${statusBadge}`}>
                  {STATUS_LABELS[trace.status]}
                </span>
                {trace.finishedAt ? (
                  <span className="text-xs text-slate-400 tabular-nums">
                    {((trace.finishedAt - trace.startedAt) / 1000).toFixed(1)}s
                  </span>
                ) : null}
                {expanded === trace.agentName ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </div>
            </button>

            {/* Expanded detail */}
            {expanded === trace.agentName ? (
              <div className="mt-2 ml-8 p-3 bg-slate-50 rounded-lg text-xs space-y-3">
                {trace.toolCalls.length > 0 ? (
                  <div>
                    <p className="font-medium text-slate-500 mb-1">工具调用</p>
                    {trace.toolCalls.map((tc, j) => (
                      <div key={j} className="flex items-center gap-2 text-slate-600 ml-2">
                        <span className="text-primary-500">◆</span>
                        <span className="font-mono text-xs">{tc.toolName}</span>
                        <span className="text-slate-400">
                          ({((tc.finishedAt || 0) - tc.startedAt) / 1000}s)
                        </span>
                      </div>
                    ))}
                  </div>
                ) : null}

                {trace.output ? (
                  <div>
                    <p className="font-medium text-slate-500 mb-1">输出预览</p>
                    <pre className="bg-white p-2 rounded border border-slate-200 overflow-auto max-h-32 text-slate-600 font-mono">
                      {JSON.stringify(trace.output, null, 2).slice(0, 500)}
                      {JSON.stringify(trace.output).length > 500 ? "\n..." : ""}
                    </pre>
                  </div>
                ) : null}

                {trace.error ? (
                  <div className="text-red-600 bg-red-50 p-2 rounded">
                    {trace.error}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
          );
        })}

        {isRunning && traces.length === 0 ? (
          <div className="text-center py-4 text-slate-400 text-sm">
            <Loader2 size={20} className="animate-spin mx-auto mb-2" />
            正在启动 Agent 协作系统...
          </div>
        ) : null}
      </div>
    </div>
  );
}
