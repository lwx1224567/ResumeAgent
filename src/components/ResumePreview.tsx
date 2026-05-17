"use client";

import { useRef } from "react";
import { Download, FileText } from "lucide-react";
import { useProfileStore } from "@/store/profile";

interface ResumePreviewProps {
  compact?: boolean;
}

export default function ResumePreview({ compact = false }: ResumePreviewProps) {
  const store = useProfileStore();
  const resumeRef = useRef<HTMLDivElement>(null);

  const handleExportPDF = async () => {
    const { default: html2canvas } = await import("html2canvas");
    const { default: jsPDF } = await import("jspdf");

    if (!resumeRef.current) return;

    const canvas = await html2canvas(resumeRef.current, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
    });

    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");
    const pageWidth = pdf.internal.pageSize.getWidth();
    const imgWidth = pageWidth - 20;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    pdf.addImage(imgData, "PNG", 10, 10, imgWidth, imgHeight);
    pdf.save(`${store.name || "resume"}-简历.pdf`);
  };

  const hasContent = store.name || store.experiences.length > 0 || store.skills.length > 0;

  return (
    <div>
      {hasContent ? (
        <>
          <div
            ref={resumeRef}
            className={`bg-white border border-slate-200 rounded-lg shadow-sm ${
              compact ? "p-6 text-sm" : "p-10 text-base"
            }`}
            style={{ fontFamily: "system-ui, sans-serif" }}
          >
            {/* Header */}
            <div className="text-center mb-6 pb-6 border-b border-slate-200">
              <h1 className={`font-bold text-slate-900 ${compact ? "text-2xl" : "text-3xl"}`}>
                {store.name || "你的姓名"}
              </h1>
              <p className="text-primary-600 font-medium mt-1">
                {store.title || "职位"}
              </p>
              <div className="flex justify-center gap-4 mt-3 text-sm text-slate-500 flex-wrap">
                {store.email && <span>{store.email}</span>}
                {store.phone && <span>{store.phone}</span>}
                {store.location && <span>{store.location}</span>}
                {store.linkedin && <span>{store.linkedin}</span>}
                {store.website && <span>{store.website}</span>}
              </div>
            </div>

            {/* Summary */}
            {store.summary && (
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-slate-900 border-l-4 border-primary-500 pl-3 mb-2">
                  个人简介
                </h2>
                <p className="text-slate-600 leading-relaxed">{store.summary}</p>
              </div>
            )}

            {/* Experience */}
            {store.experiences.length > 0 && (
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-slate-900 border-l-4 border-primary-500 pl-3 mb-3">
                  工作经历
                </h2>
                <div className="space-y-5">
                  {store.experiences.map((exp) => (
                    <div key={exp.id}>
                      <div className="flex justify-between items-baseline mb-1">
                        <h3 className="font-semibold text-slate-900">
                          {exp.title} — {exp.company}
                        </h3>
                        <span className="text-sm text-slate-400">
                          {exp.startDate} — {exp.current ? "至今" : exp.endDate}
                        </span>
                      </div>
                      {exp.bullets.length > 0 ? (
                        <ul className="list-disc list-outside ml-5 space-y-1">
                          {exp.bullets.map((b, i) => (
                            <li key={i} className="text-slate-600 leading-relaxed">
                              {b}
                            </li>
                          ))}
                        </ul>
                      ) : exp.description ? (
                        <p className="text-slate-600">{exp.description}</p>
                      ) : null}
                      {exp.highlights.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {exp.highlights.map((h, i) => (
                            <span
                              key={i}
                              className="text-xs px-2 py-0.5 bg-primary-50 text-primary-700 rounded-full font-medium"
                            >
                              {h}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Education */}
            {store.educations.length > 0 && (
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-slate-900 border-l-4 border-primary-500 pl-3 mb-3">
                  教育背景
                </h2>
                <div className="space-y-3">
                  {store.educations.map((edu) => (
                    <div key={edu.id} className="flex justify-between items-baseline">
                      <div>
                        <span className="font-semibold text-slate-900">{edu.school}</span>
                        <span className="text-slate-600 ml-2">
                          {edu.degree} · {edu.major}
                        </span>
                      </div>
                      <span className="text-sm text-slate-400">
                        {edu.startDate} — {edu.current ? "至今" : edu.endDate}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Skills */}
            {store.skills.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold text-slate-900 border-l-4 border-primary-500 pl-3 mb-3">
                  技能
                </h2>
                <div className="flex flex-wrap gap-2">
                  {store.skills.map((skill) => (
                    <span
                      key={skill.id}
                      className="px-3 py-1 bg-slate-100 rounded-full text-sm text-slate-700"
                    >
                      {skill.name}
                      <span className="text-slate-400 text-xs ml-1">
                        · {skill.level === "expert" ? "专家" : skill.level === "advanced" ? "精通" : skill.level === "intermediate" ? "熟练" : "了解"}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Export button */}
          <div className="flex justify-center mt-6 gap-3">
            <button
              onClick={handleExportPDF}
              className="btn-primary flex items-center gap-2"
            >
              <Download size={16} /> 导出 PDF
            </button>
          </div>
        </>
      ) : (
        <div className="text-center py-16">
          <FileText size={48} className="mx-auto text-slate-300 mb-4" />
          <p className="text-slate-500 text-lg mb-2">还没有简历内容</p>
          <p className="text-slate-400 text-sm mb-4">请先填写个人经历和技能</p>
          <a href="/profile" className="btn-primary inline-flex items-center gap-2">
            去填写经历
          </a>
        </div>
      )}
    </div>
  );
}
