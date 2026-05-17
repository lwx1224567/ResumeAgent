"use client";

import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import type { Skill } from "@/types";
import { useProfileStore } from "@/store/profile";

const CATEGORIES = [
  { value: "programming", label: "编程语言" },
  { value: "framework", label: "框架/工具" },
  { value: "cloud", label: "云服务" },
  { value: "database", label: "数据库" },
  { value: "language", label: "语言能力" },
  { value: "soft", label: "软技能" },
  { value: "other", label: "其他" },
];

const LEVELS = [
  { value: "beginner", label: "了解" },
  { value: "intermediate", label: "熟练" },
  { value: "advanced", label: "精通" },
  { value: "expert", label: "专家" },
];

export default function SkillEditor() {
  const { skills, addSkill, updateSkill, removeSkill } = useProfileStore();
  const [newSkillName, setNewSkillName] = useState("");

  const handleAdd = () => {
    const name = newSkillName.trim();
    if (!name) return;
    addSkill({
      id: crypto.randomUUID(),
      name,
      level: "intermediate",
      category: "other",
    });
    setNewSkillName("");
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-slate-900">技能</h2>

      <div className="flex gap-2">
        <input
          className="input-field flex-1"
          value={newSkillName}
          onChange={(e) => setNewSkillName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          placeholder="输入技能名称，例如：React、Python、项目管理"
        />
        <button onClick={handleAdd} className="btn-primary px-4 py-2 flex items-center gap-1">
          <Plus size={16} /> 添加
        </button>
      </div>

      {skills.length > 0 && (
        <div className="space-y-2">
          {skills.map((skill) => (
            <div
              key={skill.id}
              className="flex items-center gap-3 bg-slate-50 rounded-lg px-4 py-3"
            >
              <span className="flex-1 font-medium text-slate-800 text-sm">{skill.name}</span>
              <select
                className="text-xs border border-slate-200 rounded px-2 py-1 bg-white text-slate-600"
                value={skill.category}
                onChange={(e) => updateSkill(skill.id, { category: e.target.value })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
              <select
                className="text-xs border border-slate-200 rounded px-2 py-1 bg-white text-slate-600"
                value={skill.level}
                onChange={(e) => updateSkill(skill.id, { level: e.target.value as Skill["level"] })}
              >
                {LEVELS.map((l) => (
                  <option key={l.value} value={l.value}>{l.label}</option>
                ))}
              </select>
              <button
                onClick={() => removeSkill(skill.id)}
                className="text-slate-400 hover:text-red-500 transition-colors"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
