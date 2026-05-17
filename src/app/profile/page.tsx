"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, ArrowRight, Loader2, CheckCircle } from "lucide-react";
import Header from "@/components/Header";
import ExperienceEditor from "@/components/ExperienceEditor";
import SkillEditor from "@/components/SkillEditor";
import { useProfileStore } from "@/store/profile";

type Step = "basic" | "experience" | "skills";

const STEPS: { key: Step; label: string }[] = [
  { key: "basic", label: "基本信息" },
  { key: "experience", label: "工作经历" },
  { key: "skills", label: "技能" },
];

export default function ProfilePage() {
  const router = useRouter();
  const store = useProfileStore();
  const [step, setStep] = useState<Step>("basic");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);

    try {
      // First check if there's an existing profile
      const existingRes = await fetch("/api/profile");
      const existing = existingRes.ok ? await existingRes.json() : null;

      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: existing?.id || undefined,
          name: store.name,
          title: store.title,
          phone: store.phone,
          email: store.email,
          location: store.location,
          linkedin: store.linkedin,
          website: store.website,
          summary: store.summary,
          experiences: store.experiences,
          educations: store.educations,
          skills: store.skills,
        }),
      });

      if (!res.ok) throw new Error("保存失败");
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      console.error("Save error:", err);
    } finally {
      setSaving(false);
    }
  };

  const currentIndex = STEPS.findIndex((s) => s.key === step);

  return (
    <>
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Step indicator */}
        <div className="flex items-center justify-center mb-10">
          {STEPS.map((s, i) => (
            <div key={s.key} className="flex items-center">
              <button
                onClick={() => setStep(s.key)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  step === s.key
                    ? "bg-primary-600 text-white shadow-md"
                    : i < currentIndex
                    ? "bg-primary-50 text-primary-600"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs">
                  {i + 1}
                </span>
                {s.label}
              </button>
              {i < STEPS.length - 1 && (
                <div
                  className={`w-10 h-0.5 mx-1 ${
                    i < currentIndex ? "bg-primary-300" : "bg-slate-200"
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        {/* Step content */}
        <div className="mb-8">
          {step === "basic" && <BasicInfoStep />}
          {step === "experience" && <ExperienceEditor />}
          {step === "skills" && <SkillEditor />}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between pt-6 border-t border-slate-200">
          <button
            onClick={() => {
              const prev = STEPS[currentIndex - 1];
              if (prev) setStep(prev.key);
            }}
            disabled={currentIndex === 0}
            className="btn-secondary disabled:opacity-0"
          >
            上一步
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-secondary flex items-center gap-2"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              {saved ? "已保存" : "保存草稿"}
            </button>

            {currentIndex < STEPS.length - 1 ? (
              <button
                onClick={() => setStep(STEPS[currentIndex + 1].key)}
                className="btn-primary flex items-center gap-2"
              >
                下一步 <ArrowRight size={16} />
              </button>
            ) : (
              <button
                onClick={() => router.push("/resume")}
                className="btn-primary flex items-center gap-2"
              >
                预览简历 <ArrowRight size={16} />
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function BasicInfoStep() {
  const store = useProfileStore();
  const { name, title, email, phone, location, linkedin, website } = store;

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold text-slate-900">基本信息</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-slate-700 mb-1">姓名</label>
          <input
            className="input-field"
            value={name}
            onChange={(e) => store.setField("name", e.target.value)}
            placeholder="你的姓名"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">当前/目标职位</label>
          <input
            className="input-field"
            value={title}
            onChange={(e) => store.setField("title", e.target.value)}
            placeholder="例如：高级前端工程师"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">邮箱</label>
          <input
            className="input-field"
            type="email"
            value={email}
            onChange={(e) => store.setField("email", e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">电话</label>
          <input
            className="input-field"
            value={phone}
            onChange={(e) => store.setField("phone", e.target.value)}
            placeholder="你的手机号"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">所在城市</label>
          <input
            className="input-field"
            value={location}
            onChange={(e) => store.setField("location", e.target.value)}
            placeholder="例如：北京"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">LinkedIn</label>
          <input
            className="input-field"
            value={linkedin}
            onChange={(e) => store.setField("linkedin", e.target.value)}
            placeholder="https://linkedin.com/in/..."
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">个人网站/GitHub</label>
          <input
            className="input-field"
            value={website}
            onChange={(e) => store.setField("website", e.target.value)}
            placeholder="https://github.com/..."
          />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">个人简介</label>
        <textarea
          className="input-field min-h-[80px]"
          value={store.summary}
          onChange={(e) => store.setField("summary", e.target.value)}
          placeholder="简要介绍你的职业背景和核心优势，2-3 句话即可"
        />
      </div>
    </div>
  );
}
