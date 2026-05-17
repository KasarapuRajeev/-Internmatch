export type ApplyRecommendation = "APPLY_NOW" | "IMPROVE_FIRST" | "SKIP_FOR_NOW";

export type ResumeBulletImprovement = {
  originalIssue: string;
  improvedBullet: string;
  whyItHelps: string;
};

export type PartialSkillMatch = {
  skill: string;
  currentEvidence: string;
  gap: string;
};

export type ReadinessReport = {
  engine: "ai" | "keyword";
  analyzerProvider?: "openai" | "gemini" | "keyword";
  apiMessages?: string[];
  partialMatches?: PartialSkillMatch[];
  skillFitScore: number;
  projectRelevanceScore: number;
  experienceFitScore: number;
  resumeClarityScore: number;
  confidenceScore: number;
  applyRecommendation: ApplyRecommendation;
  summary: string;
  matchedEvidence: string[];
  missingProofPoints: string[];
  resumeBulletImprovements: ResumeBulletImprovement[];
  sevenDayPlan: string[];
};

export type AnalysisResult = {
  matchScore: number;
  matchedSkills: string[];
  partialMatches?: PartialSkillMatch[];
  missingSkills: string[];
  suggestions: string[];
  suggestedProjects: string[];
  readinessReport: ReadinessReport;
};
