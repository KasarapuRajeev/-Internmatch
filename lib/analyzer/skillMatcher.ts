import { AnalysisResult } from "../../types/analysis";
import { skillKeywords } from "./skillKeywords";

function normalizeText(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9+#.\s-]/g, " ");
}

function findSkills(text: string) {
  const normalizedText = normalizeText(text);

  return skillKeywords.filter((skill) => normalizedText.includes(skill));
}

function unique(values: string[]) {
  return [...new Set(values)];
}

function buildSuggestions(missingSkills: string[], matchScore: number) {
  const suggestions = [
    "Add internship-relevant projects with clear outcomes and tools used.",
    "Rewrite resume bullets to show impact, numbers, and responsibilities.",
  ];

  if (missingSkills.length > 0) {
    suggestions.unshift(`Add evidence for these missing skills: ${missingSkills.slice(0, 4).join(", ")}.`);
  }

  if (matchScore < 50) {
    suggestions.push("Apply after improving the strongest missing skills first.");
  }

  return suggestions;
}

function buildProjectIdeas(missingSkills: string[]) {
  if (missingSkills.length === 0) {
    return [
      "Create a short case study that explains one strong existing project.",
      "Add a polished README and screenshots to your best portfolio project.",
    ];
  }

  return missingSkills.slice(0, 4).map((skill) => {
    return `Build a small project that proves ${skill}, then add it to your resume with a measurable result.`;
  });
}

export function analyzeResumeMatch(resumeText: string, jobDescription: string): AnalysisResult {
  const resumeSkills = unique(findSkills(resumeText));
  const jobSkills = unique(findSkills(jobDescription));
  const matchedSkills = jobSkills.filter((skill) => resumeSkills.includes(skill));
  const missingSkills = jobSkills.filter((skill) => !resumeSkills.includes(skill));
  const matchScore =
    jobSkills.length === 0
      ? 0
      : Math.round((matchedSkills.length / jobSkills.length) * 100);

  return {
    matchScore,
    matchedSkills,
    missingSkills,
    suggestions: buildSuggestions(missingSkills, matchScore),
    suggestedProjects: buildProjectIdeas(missingSkills),
  };
}
