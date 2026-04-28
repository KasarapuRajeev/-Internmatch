export type AnalysisResult = {
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  suggestions: string[];
  suggestedProjects: string[];
};
