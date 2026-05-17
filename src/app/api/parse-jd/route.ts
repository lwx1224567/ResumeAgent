import { NextRequest, NextResponse } from "next/server";
import { parseJD } from "@/lib/claude";

export async function POST(req: NextRequest) {
  try {
    const { jdText } = await req.json();

    if (!jdText || jdText.trim().length < 20) {
      return NextResponse.json(
        { error: "请提供至少 20 个字的 JD 描述" },
        { status: 400 }
      );
    }

    const result = await parseJD(jdText);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Parse JD API error:", error);
    const message =
      error instanceof Error ? error.message : "JD 解析失败，请稍后重试";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
