export const POLISH_EXPERIENCE_PROMPT = `你是一位资深简历顾问和 HR 专家。请将以下原始工作经历改写为专业的简历 bullet points。

要求：
1. 使用 STAR 法则（情境-任务-行动-结果）结构
2. 每个 bullet 以强动作动词开头（如：主导、设计、构建、优化、驱动、重构、交付）
3. 尽可能量化成果（数字、百分比、规模）。如果原文缺少数据，在【】中标注可追问的数据点
4. 每条 bullet 不超过 1.5 行（约 30-40 个中文字符）
5. 针对岗位关键词做自然嵌入，但不要堆砌
6. 避免使用"负责""参与"等弱动词

原始经历：
{raw_experience}

目标岗位关键词：{target_keywords}

请严格返回如下 JSON 格式（不要包含 markdown 代码块标记）：
{
  "bullets": ["bullet1", "bullet2", "bullet3"],
  "highlights": ["量化亮点1", "量化亮点2"],
  "suggestions": ["改进建议1", "改进建议2"]
}`;

export const PARSE_JD_PROMPT = `解析以下招聘 JD，提取结构化信息。返回严格的 JSON 格式（不要包含 markdown 代码块标记）：

{
  "title": "职位名称",
  "company": "公司名（如有）",
  "hardSkills": ["技能1", "技能2"],
  "softSkills": ["技能1", "技能2"],
  "keywords": ["关键词1", "关键词2"],
  "minYears": 数字或null,
  "responsibilities": ["职责描述1", "职责描述2"],
  "niceToHave": ["加分项1", "加分项2"],
  "industryKeywords": ["行业关键词"]
}

JD 文本：
{jd_text}`;

export const MATCH_ANALYSIS_PROMPT = `对比以下用户 Profile 和目标 JD，进行匹配度分析。返回严格的 JSON 格式（不要包含 markdown 代码块标记）：

{
  "overallScore": 0-100,
  "skillMatch": { "matched": [], "missing": [], "score": 0-100 },
  "experienceMatch": { "strengths": [], "gaps": [], "score": 0-100 },
  "keywordOverlap": { "present": [], "absent": [], "percentage": 0-100 },
  "adjustmentPlan": [
    { "action": "reorder", "target": "具体段落/技能", "instruction": "具体调整指令" }
  ],
  "summary": "一句话总结匹配情况和关键差距"
}

用户 Profile：
{profile_json}

JD 解析结果：
{jd_parsed_json}`;

export const GENERATE_SUMMARY_PROMPT = `为目标岗位生成一段 2-3 句的个人总结/求职意向。

要求：
- 第一句：职业定位 + 核心优势
- 第二句：与岗位最相关的 1-2 项关键成就（含数据）
- 语气专业但不浮夸，避免"热爱""充满激情"等空洞词汇
- 长度控制在 80-150 字

目标岗位：{job_title}
用户背景：{profile_summary}
岗位关键要求：{jd_key_requirements}`;
