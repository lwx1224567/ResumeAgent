import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "ResumeAgent - 简历优化 AI",
  description: "输入经历，AI 帮你生成专业简历，针对不同岗位自动优化",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className={inter.className}>
        <main className="min-h-screen bg-slate-50">{children}</main>
      </body>
    </html>
  );
}
