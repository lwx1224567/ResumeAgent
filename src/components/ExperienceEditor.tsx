"use client";

import { useState } from "react";
import { Wand2, Plus, Trash2, Loader2, Network } from "lucide-react";
import type { Experience } from "@/types";
import type { AgentTrace } from "@/agents/types";
import { useProfileStore } from "@/store/profile";
import AgentThinking from "./AgentThinking";

function newExperience(): Experience {
  return {
    id: crypto.randomUUID(),
    company: "",
    title: "",
    startDate: "",
    endDate: "",
    current: false,
    description: "",
    bullets: [],
    highlights: [],
    order: 0,
  };
}

export default function ExperienceEditor() {
  const {
    experiences,
    addExperience,
    updateExperience,
    removeExperience,
    isPolishing,
    setPolishing,
    setPolishError,
  } = useProfileStore();

  const [polishIndex, setPolishIndex] = useState<number | null>(null);
  const [agentTraces, setAgentTraces] = useState<AgentTrace[]>([]);
  const [showAgents, setShowAgents] = useState(false);

  const handlePolish = async (index: number) => {
    const exp = experiences[index];
    if (!exp.description.trim()) return;

    setPolishIndex(index);
    setPolishing(true);
    setPolishError(null);
    setAgentTraces([]);
    setShowAgents(true);

    try {
      const rawText = `${exp.title} @ ${exp.company}\n${exp.description}`;

      // Call the multi-agent API — it runs ProfileExtractor → ResumeWriter → Reviewer
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "full_flow",
          payload: { rawText },
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Agent 执行失败");

      // Show agent execution traces
      if (data.traces) {
        setAgentTraces(data.traces);
      }

      // Extract bullets from the result
      const output = data.output;
      const resumeData = output?.resume || output;
      const experienceBullets = resumeData?.experiences?.[0]?.bullets || [];
      const experienceHighlights = resumeData?.experiences?.[0]?.highlights || [];

      if (experienceBullets.length === 0 && resumeData?.bullets) {
        // Fallback for direct polish format
        updateExperience(exp.id, {
          bullets: resumeData.bullets || [],
          highlights: resumeData.highlights || [],
        });
      } else {
        updateExperience(exp.id, {
          bullets: experienceBullets,
          highlights: experienceHighlights,
        });
      }
    } catch (err) {
      setPolishError(err instanceof Error ? err.message : "润色失败");
    } finally {
      setPolishing(false);
      setPolishIndex(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">工作经历</h2>
        <button
          onClick={() => addExperience(newExperience())}
          className="flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700 font-medium"
        >
          <Plus size={16} /> 添加经历
        </button>
      </div>

      {/* Agent execution visualization */}
      {showAgents && <AgentThinking traces={agentTraces} isRunning={isPolishing} />}

      {experiences.map((exp, i) => (
        <div key={exp.id} className="card space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">经历 {i + 1}</span>
            <button
              onClick={() => removeExperience(exp.id)}
              className="text-slate-400 hover:text-red-500 transition-colors"
            >
              <Trash2 size={16} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">公司</label>
              <input
                className="input-field"
                value={exp.company}
                onChange={(e) => updateExperience(exp.id, { company: e.target.value })}
                placeholder="例如：字节跳动"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">职位</label>
              <input
                className="input-field"
                value={exp.title}
                onChange={(e) => updateExperience(exp.id, { title: e.target.value })}
                placeholder="例如：高级前端工程师"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">开始日期</label>
              <input
                type="month"
                className="input-field"
                value={exp.startDate}
                onChange={(e) => updateExperience(exp.id, { startDate: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">结束日期</label>
              <input
                type="month"
                className="input-field"
                value={exp.endDate || ""}
                disabled={exp.current}
                onChange={(e) => updateExperience(exp.id, { endDate: e.target.value })}
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={exp.current}
                  onChange={(e) =>
                    updateExperience(exp.id, {
                      current: e.target.checked,
                      endDate: e.target.checked ? null : exp.endDate,
                    })
                  }
                  className="rounded"
                />
                至今
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              原始描述（做了什么、取得什么成果）
            </label>
            <textarea
              className="input-field min-h-[80px]"
              value={exp.description}
              onChange={(e) => updateExperience(exp.id, { description: e.target.value })}
              placeholder="尽可能详细地描述你的工作内容和成果，包含具体数据更好。例如：负责用户增长相关功能开发，通过优化注册流程将转化率从 12% 提升到 18%"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => handlePolish(i)}
              disabled={isPolishing || !exp.description.trim()}
              className="flex items-center gap-2 text-sm font-medium text-primary-600 hover:text-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {polishIndex === i && isPolishing ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Wand2 size={16} />
              )}
              多 Agent 润色
            </button>
            <span className="text-xs text-slate-400">
              ProfileExtractor → ResumeWriter → Reviewer
            </span>
          </div>

          {exp.bullets.length > 0 && (
            <div className="bg-primary-50 rounded-lg p-4 space-y-2">
              <p className="text-xs font-medium text-primary-700 mb-2">AI 润色结果（可编辑）</p>
              {exp.bullets.map((bullet, bi) => (
                <div key={bi} className="flex gap-2 items-start">
                  <span className="text-primary-400 mt-2 text-xs">●</span>
                  <input
                    className="flex-1 bg-transparent text-sm text-slate-800 border-b border-transparent hover:border-primary-300 focus:border-primary-500 focus:outline-none px-1 py-1"
                    value={bullet}
                    onChange={(e) => {
                      const newBullets = [...exp.bullets];
                      newBullets[bi] = e.target.value;
                      updateExperience(exp.id, { bullets: newBullets });
                    }}
                  />
                </div>
              ))}
            </div>
          )}

          {exp.highlights.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {exp.highlights.map((h, hi) => (
                <span
                  key={hi}
                  className="inline-flex items-center px-2 py-1 rounded-full bg-green-50 text-green-700 text-xs font-medium"
                >
                  {h}
                </span>
              ))}
            </div>
          )}
        </div>
      ))}

      {experiences.length === 0 && (
        <div className="text-center py-10 text-slate-400">
          <p className="text-lg mb-2">还没有添加工作经历</p>
          <button
            onClick={() => addExperience(newExperience())}
            className="text-primary-600 hover:text-primary-700 font-medium text-sm"
          >
            + 添加第一段经历
          </button>
        </div>
      )}
    </div>
  );
}
