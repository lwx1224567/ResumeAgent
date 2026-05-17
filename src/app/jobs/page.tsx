"use client";

import { useState } from "react";
import { Search, Loader2, Network } from "lucide-react";
import Header from "@/components/Header";
import AgentThinking from "@/components/AgentThinking";
import AgentChain from "@/components/AgentChain";
import type { AgentTrace } from "@/agents/types";

function JDAnalysisResult({ result }: { result: Record<string, unknown> }) {
  const title = String(result.title || "分析结果");
  const company = result.company ? String(result.company) : "";
  const implicitReqs = Array.isArray(result.implicitReqs) ? result.implicitReqs as string[] : [];
  const hardSkills = Array.isArray(result.hardSkills) ? result.hardSkills as string[] : [];
  const softSkills = Array.isArray(result.softSkills) ? result.softSkills as string[] : [];
  const keywords = Array.isArray(result.keywords) ? result.keywords as string[] : [];
  const responsibilities = Array.isArray(result.responsibilities) ? result.responsibilities as string[] : [];

  return (
    <div className="card space-y-4">
      <div className="flex items-center gap-2">
        <Network size={16} className="text-primary-500" />
        <h2 className="font-semibold text-slate-900">{title}</h2>
        {company && <span className="text-sm text-slate-500">@{company}</span>}
      </div>

      {implicitReqs.length > 0 && (
        <div className="bg-amber-50 rounded-lg p-3 border border-amber-200">
          <h3 className="text-sm font-medium text-amber-800 mb-2">隐性需求（JD 没明说但实际要求）</h3>
          <div className="flex flex-wrap gap-2">
            {implicitReqs.map((s, i) => (
              <span key={i} className="px-2 py-1 bg-white text-amber-700 rounded text-sm border border-amber-300">{s}</span>
            ))}
          </div>
        </div>
      )}

      {hardSkills.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-slate-500 mb-2">硬技能要求</h3>
          <div className="flex flex-wrap gap-2">
            {hardSkills.map((s, i) => (
              <span key={i} className="px-2 py-1 bg-blue-50 text-blue-700 rounded text-sm">{s}</span>
            ))}
          </div>
        </div>
      )}

      {softSkills.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-slate-500 mb-2">软技能要求</h3>
          <div className="flex flex-wrap gap-2">
            {softSkills.map((s, i) => (
              <span key={i} className="px-2 py-1 bg-green-50 text-green-700 rounded text-sm">{s}</span>
            ))}
          </div>
        </div>
      )}

      {keywords.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-slate-500 mb-2">关键词</h3>
          <div className="flex flex-wrap gap-2">
            {keywords.map((k, i) => (
              <span key={i} className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-sm">{k}</span>
            ))}
          </div>
        </div>
      )}

      {responsibilities.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-slate-500 mb-2">主要职责</h3>
          <ul className="list-disc list-inside space-y-1">
            {responsibilities.map((r, i) => (
              <li key={i} className="text-sm text-slate-600">{r}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function JobsPage() {
  const [jdText, setJdText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [traces, setTraces] = useState<AgentTrace[]>([]);

  const handleParse = async () => {
    if (!jdText.trim()) return;
    setParsing(true);
    setError(null);
    setTraces([]);

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "analyze_jd",
          payload: { jdText },
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "解析失败");

      setResult(data.output as Record<string, unknown>);
      if (data.traces) setTraces(data.traces);
    } catch (err) {
      setError(err instanceof Error ? err.message : "解析失败");
    } finally {
      setParsing(false);
    }
  };

  return (
    <>
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-slate-900 mb-2">岗位优化</h1>
        <p className="text-sm text-slate-500 mb-6">
          粘贴 JD，JDAnalyzer Agent 自动提取结构化要求
        </p>

        <AgentThinking traces={traces} isRunning={parsing} />

        <div className="card mb-6">
          <h2 className="font-semibold text-slate-900 mb-3">粘贴职位 JD</h2>
          <textarea
            className="input-field min-h-[200px] mb-4"
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
            placeholder="将目标岗位的 JD（职位描述）粘贴到这里，JDAnalyzer Agent 将自动分析提取技能、关键词和隐性需求..."
          />
          <button
            onClick={handleParse}
            disabled={parsing || !jdText.trim()}
            className="btn-primary flex items-center gap-2"
          >
            {parsing ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
            分析岗位要求
          </button>
          {error && <p className="text-red-500 text-sm mt-3">{error}</p>}
        </div>

        {traces.length > 0 && <AgentChain traces={traces} />}
        {result && <JDAnalysisResult result={result} />}
      </div>
    </>
  );
}
