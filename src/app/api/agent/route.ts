import { NextRequest, NextResponse } from "next/server";
import { createAgentSession } from "@/agents/session";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, payload } = body as {
      action: "extract" | "generate" | "analyze_jd" | "match_and_adjust" | "full_flow";
      payload: Record<string, unknown>;
    };

    const session = createAgentSession();
    let result;

    switch (action) {
      case "extract": {
        const rawText = payload.rawText as string;
        if (!rawText || rawText.trim().length < 10) {
          return NextResponse.json(
            { error: "请提供至少 10 个字的经历描述" },
            { status: 400 }
          );
        }
        const extracted = await session.extractProfile(rawText);
        result = {
          output: extracted.result.output,
          traces: session.getTraces(),
        };
        break;
      }

      case "generate": {
        const profile = payload.profile;
        const keywords = (payload.keywords as string[]) || [];
        if (!profile) {
          return NextResponse.json(
            { error: "请提供完整的 Profile 数据" },
            { status: 400 }
          );
        }
        const generated = await session.generateResume(profile as never, keywords);
        result = {
          output: generated.result.output,
          traces: session.getTraces(),
        };
        break;
      }

      case "analyze_jd": {
        const jdText = payload.jdText as string;
        if (!jdText || jdText.trim().length < 20) {
          return NextResponse.json(
            { error: "请提供至少 20 个字的 JD 描述" },
            { status: 400 }
          );
        }
        const analyzed = await session.analyzeJD(jdText);
        result = {
          output: analyzed.result.output,
          traces: session.getTraces(),
        };
        break;
      }

      case "match_and_adjust": {
        const { profile, parsedJD } = payload as {
          profile: Record<string, unknown>;
          parsedJD: Record<string, unknown>;
        };
        if (!profile || !parsedJD) {
          return NextResponse.json(
            { error: "请提供 Profile 和解析后的 JD" },
            { status: 400 }
          );
        }
        const matchResult = await session.matchAndAdjust(profile as never, parsedJD as never);
        result = {
          output: {
            match: matchResult.matchResult.output,
            adjustedResume: matchResult.adjustedResume?.output,
          },
          traces: session.getTraces(),
        };
        break;
      }

      case "full_flow": {
        // Complete flow: extract → generate → review (with optional JD)
        const { rawText, jdText } = payload as {
          rawText?: string;
          jdText?: string;
        };

        if (!rawText || rawText.trim().length < 10) {
          return NextResponse.json(
            { error: "请提供经历文本" },
            { status: 400 }
          );
        }

        const allTraces: import("@/agents/types").AgentTrace[] = [];

        // Step 1: Extract
        const extracted = await session.extractProfile(rawText);
        allTraces.push(...extracted.traces);

        // Step 2: If JD provided, analyze and match
        if (jdText && jdText.trim().length > 20) {
          const jdResult = await session.analyzeJD(jdText);
          allTraces.push(...jdResult.traces);

          const matchResult = await session.matchAndAdjust(
            extracted.result.output as never,
            jdResult.result.output as never
          );
          allTraces.push(...matchResult.traces);

          result = {
            output: {
              profile: extracted.result.output,
              jd: jdResult.result.output,
              match: matchResult.matchResult.output,
              adjustedResume: matchResult.adjustedResume?.output,
            },
            traces: allTraces,
          };
        } else {
          // No JD — just generate from profile
          const generated = await session.generateResume(
            extracted.result.output as never
          );
          allTraces.push(...generated.traces);

          result = {
            output: {
              profile: extracted.result.output,
              resume: generated.result.output,
            },
            traces: allTraces,
          };
        }

        break;
      }

      default:
        return NextResponse.json(
          { error: `Unknown action: ${action}` },
          { status: 400 }
        );
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Agent API error:", error);
    const message = error instanceof Error ? error.message : "Agent 执行失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
