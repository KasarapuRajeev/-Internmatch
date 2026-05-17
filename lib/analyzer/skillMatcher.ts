import { AnalysisResult } from "../../types/analysis";
import { getRecommendationForScore } from "./recommendation";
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
    partialMatches: [],
    missingSkills,
    suggestions: buildSuggestions(missingSkills, matchScore),
    suggestedProjects: buildProjectIdeas(missingSkills),
    readinessReport: {
      engine: "keyword",
      skillFitScore: matchScore,
      projectRelevanceScore: Math.max(0, matchScore - 10),
      experienceFitScore: Math.max(0, matchScore - 15),
      resumeClarityScore: 60,
      confidenceScore: jobSkills.length === 0 ? 35 : 55,
      applyRecommendation: getRecommendationForScore(matchScore),
      summary:
        "AI analysis was unavailable, so this report used keyword fallback. Try again after quota resets or check your AI API key.",
      matchedEvidence: matchedSkills.map((skill) => `Your resume appears to show ${skill}.`),
      missingProofPoints: missingSkills.map((skill) => `The job mentions ${skill}, but your resume does not clearly prove it.`),
      resumeBulletImprovements: [
        {
          originalIssue: "Resume bullets may not show measurable outcomes.",
          improvedBullet: "Built a project using relevant tools and improved a clear metric or user workflow.",
          whyItHelps: "Internship reviewers need proof of skill, not only a list of technologies.",
        },
      ],
      sevenDayPlan: [
        "Day 1: Add the most important missing skills to a focused learning plan.",
        "Day 2-3: Build a small project that proves one missing skill.",
        "Day 4: Add screenshots, README, and measurable outcomes.",
        "Day 5: Rewrite resume bullets around impact.",
        "Day 6: Tailor the resume to the internship description.",
        "Day 7: Apply and track the deadline.",
      ],
    },
  };
}
