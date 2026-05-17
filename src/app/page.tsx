"use client";

import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-4">
      <div className="text-center max-w-2xl">
        <h1 className="text-5xl font-bold text-slate-900 mb-4 tracking-tight">
          Resume<span className="text-primary-600">Agent</span>
        </h1>
        <p className="text-xl text-slate-600 mb-3">
          AI 驱动的简历优化助手
        </p>
        <p className="text-slate-500 mb-10 leading-relaxed">
          输入你的原始经历，AI 自动润色为专业简历
          <br />
          针对不同岗位智能调整重点，提升面试邀请率
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10 text-left">
          <div className="card">
            <div className="text-3xl mb-3">1</div>
            <h3 className="font-semibold text-slate-900 mb-2">输入经历</h3>
            <p className="text-sm text-slate-500">
              自由文本、分步引导或上传旧简历，AI 自动解析结构化
            </p>
          </div>
          <div className="card">
            <div className="text-3xl mb-3">2</div>
            <h3 className="font-semibold text-slate-900 mb-2">AI 润色</h3>
            <p className="text-sm text-slate-500">
              STAR 法则重写 + 量化增强 + 动作动词替换，ATS 友好格式
            </p>
          </div>
          <div className="card">
            <div className="text-3xl mb-3">3</div>
            <h3 className="font-semibold text-slate-900 mb-2">岗位优化</h3>
            <p className="text-sm text-slate-500">
              粘贴 JD 自动匹配分析，针对性调整措辞和经历排序
            </p>
          </div>
        </div>

        <button
          onClick={() => router.push("/profile")}
          className="btn-primary text-lg px-10 py-4"
        >
          开始创建简历
        </button>
      </div>
    </div>
  );
}
