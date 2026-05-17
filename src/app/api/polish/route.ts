import { NextRequest, NextResponse } from "next/server";
import { polishExperience } from "@/lib/claude";

export async function POST(req: NextRequest) {
  try {
    const { rawExperience, targetKeywords = [] } = await req.json();

    if (!rawExperience || rawExperience.trim().length < 10) {
      return NextResponse.json(
        { error: "请提供至少 10 个字的经历描述" },
        { status: 400 }
      );
    }

    const result = await polishExperience(rawExperience, targetKeywords);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Polish API error:", error);
    const message =
      error instanceof Error ? error.message : "AI 润色失败，请稍后重试";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
