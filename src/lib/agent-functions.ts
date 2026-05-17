import { askAI, cleanJSON } from "./ai-client";

export async function polishExperience(
  rawExperience: string,
  targetKeywords: string[] = []
): Promise<{ bullets: string[]; highlights: string[]; suggestions: string[] }> {
  const { POLISH_EXPERIENCE_PROMPT } = await import("./prompts");
  const userMsg = POLISH_EXPERIENCE_PROMPT.replace("{raw_experience}", rawExperience).replace(
    "{target_keywords}",
    targetKeywords.join("、") || "通用"
  );
  const result = await askAI(
    "你是一个专业的简历优化助手。始终返回合法的 JSON，不要包含任何其他文字。",
    userMsg
  );
  return JSON.parse(cleanJSON(result));
}

export async function parseJD(jdText: string): Promise<{
  title: string;
  company: string;
  hardSkills: string[];
  softSkills: string[];
  keywords: string[];
  minYears: number | null;
  responsibilities: string[];
  niceToHave: string[];
  industryKeywords: string[];
}> {
  const { PARSE_JD_PROMPT } = await import("./prompts");
  const userMsg = PARSE_JD_PROMPT.replace("{jd_text}", jdText);
  const result = await askAI(
    "你是一个专业的 JD 解析助手。始终返回合法的 JSON，不要包含任何其他文字。",
    userMsg
  );
  return JSON.parse(cleanJSON(result));
}

export async function analyzeMatch(
  profileJson: string,
  jdParsedJson: string
): Promise<{
  overallScore: number;
  skillMatch: { matched: string[]; missing: string[]; score: number };
  experienceMatch: { strengths: string[]; gaps: string[]; score: number };
  keywordOverlap: { present: string[]; absent: string[]; percentage: number };
  adjustmentPlan: { action: string; target: string; instruction: string }[];
  summary: string;
}> {
  const { MATCH_ANALYSIS_PROMPT } = await import("./prompts");
  const userMsg = MATCH_ANALYSIS_PROMPT.replace("{profile_json}", profileJson).replace(
    "{jd_parsed_json}",
    jdParsedJson
  );
  const result = await askAI(
    "你是一个专业的简历匹配分析助手。始终返回合法的 JSON，不要包含任何其他文字。",
    userMsg
  );
  return JSON.parse(cleanJSON(result));
}

export async function generateSummary(
  jobTitle: string,
  profileSummary: string,
  jdKeyRequirements: string
): Promise<string> {
  const { GENERATE_SUMMARY_PROMPT } = await import("./prompts");
  const userMsg = GENERATE_SUMMARY_PROMPT.replace("{job_title}", jobTitle)
    .replace("{profile_summary}", profileSummary)
    .replace("{jd_key_requirements}", jdKeyRequirements);
  return askAI(
    "你是一个专业的简历顾问。只返回个人总结文本，不要包含任何其他内容。",
    userMsg,
    { maxTokens: 512 }
  );
}
