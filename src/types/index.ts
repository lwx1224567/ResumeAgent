// ---- Profile types ----

export interface Experience {
  id: string;
  company: string;
  title: string;
  startDate: string;
  endDate: string | null;
  current: boolean;
  description: string;
  bullets: string[];
  highlights: string[];
  order: number;
}

export interface Education {
  id: string;
  school: string;
  degree: string;
  major: string;
  startDate: string;
  endDate: string | null;
  current: boolean;
  order: number;
}

export interface Skill {
  id: string;
  name: string;
  level: "beginner" | "intermediate" | "advanced" | "expert";
  category: string;
}

export interface Profile {
  id: string;
  name: string;
  title: string;
  phone: string;
  email: string;
  location: string;
  linkedin: string;
  website: string;
  summary: string;
  experiences: Experience[];
  educations: Education[];
  skills: Skill[];
}

// ---- Resume types ----

export interface ResumeSection {
  type: "summary" | "experience" | "education" | "skills";
  title: string;
  content: unknown;
}

export interface Resume {
  id: string;
  profileId: string;
  jobId: string | null;
  version: number;
  templateId: string;
  sections: ResumeSection[];
  matchScore: number | null;
  status: "draft" | "final" | "archived";
  createdAt: string;
}

// ---- Job types ----

export interface ParsedJob {
  id: string;
  title: string;
  company: string;
  hardSkills: string[];
  softSkills: string[];
  keywords: string[];
  minYears: number | null;
  responsibilities: string[];
  niceToHave: string[];
  industryKeywords: string[];
}

// ---- AI API types ----

export interface PolishRequest {
  rawExperience: string;
  targetKeywords: string[];
}

export interface PolishResponse {
  bullets: string[];
  highlights: string[];
  suggestions: string[];
}

export interface MatchAnalysis {
  overallScore: number;
  skillMatch: { matched: string[]; missing: string[]; score: number };
  experienceMatch: { strengths: string[]; gaps: string[]; score: number };
  keywordOverlap: { present: string[]; absent: string[]; percentage: number };
  adjustmentPlan: AdjustmentAction[];
  summary: string;
}

export interface AdjustmentAction {
  action: "reorder" | "rewrite" | "highlight" | "add_summary";
  target: string;
  instruction: string;
}
