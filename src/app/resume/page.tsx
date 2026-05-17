"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import ResumePreview from "@/components/ResumePreview";
import { useProfileStore } from "@/store/profile";

export default function ResumePage() {
  const store = useProfileStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load profile from database on mount
    async function loadProfile() {
      try {
        const res = await fetch("/api/profile");
        if (!res.ok) return;
        const data = await res.json();
        if (!data) return;

        // Populate store from DB
        store.setField("name", data.name || "");
        store.setField("title", data.title || "");
        store.setField("email", data.email || "");
        store.setField("phone", data.phone || "");
        store.setField("location", data.location || "");
        store.setField("linkedin", data.linkedin || "");
        store.setField("website", data.website || "");
        store.setField("summary", data.summary || "");

        // Reset and repopulate
        if (data.experiences) {
          data.experiences.forEach((e: { id: string; bullets: string; highlights: string }) => {
            store.addExperience({
              id: e.id,
              company: (e as Record<string, unknown>).company as string || "",
              title: (e as Record<string, unknown>).title as string || "",
              startDate: (e as Record<string, unknown>).startDate as string || "",
              endDate: (e as Record<string, unknown>).endDate as string || null,
              current: (e as Record<string, unknown>).current as boolean || false,
              description: (e as Record<string, unknown>).description as string || "",
              bullets: safeParse(e.bullets),
              highlights: safeParse(e.highlights),
              order: (e as Record<string, unknown>).order as number || 0,
            });
          });
        }
        if (data.educations) {
          data.educations.forEach((e: { id: string }) => {
            store.addEducation({
              id: e.id,
              school: (e as Record<string, unknown>).school as string || "",
              degree: (e as Record<string, unknown>).degree as string || "",
              major: (e as Record<string, unknown>).major as string || "",
              startDate: (e as Record<string, unknown>).startDate as string || "",
              endDate: (e as Record<string, unknown>).endDate as string || null,
              current: (e as Record<string, unknown>).current as boolean || false,
              order: (e as Record<string, unknown>).order as number || 0,
            });
          });
        }
        if (data.skills) {
          data.skills.forEach((s: { id: string }) => {
            store.addSkill({
              id: s.id,
              name: (s as Record<string, unknown>).name as string || "",
              level: ((s as Record<string, unknown>).level as "beginner" | "intermediate" | "advanced" | "expert") || "intermediate",
              category: (s as Record<string, unknown>).category as string || "other",
            });
          });
        }
      } catch (err) {
        console.error("Failed to load profile:", err);
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <Header />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-slate-900">简历预览</h1>
          <div className="flex items-center gap-3">
            <a href="/profile" className="btn-secondary text-sm">
              编辑经历
            </a>
            <a href="/jobs" className="btn-secondary text-sm">
              岗位优化
            </a>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-16 text-slate-400">加载中...</div>
        ) : (
          <ResumePreview />
        )}
      </div>
    </>
  );
}

function safeParse(val: string): string[] {
  try {
    return JSON.parse(val);
  } catch {
    return [];
  }
}
