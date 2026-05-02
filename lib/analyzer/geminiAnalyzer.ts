import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, ReadinessReport } from "../../types/analysis";

const reportSchema = {
  type: Type.OBJECT,
  properties: {
    matchScore: { type: Type.INTEGER },
    matchedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
    missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
    suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
    suggestedProjects: { type: Type.ARRAY, items: { type: Type.STRING } },
    readinessReport: {
      type: Type.OBJECT,
      properties: {
        engine: { type: Type.STRING },
        skillFitScore: { type: Type.INTEGER },
        projectRelevanceScore: { type: Type.INTEGER },
        experienceFitScore: { type: Type.INTEGER },
        resumeClarityScore: { type: Type.INTEGER },
        confidenceScore: { type: Type.INTEGER },
        applyRecommendation: { type: Type.STRING },
        summary: { type: Type.STRING },
        matchedEvidence: { type: Type.ARRAY, items: { type: Type.STRING } },
        missingProofPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
        resumeBulletImprovements: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              originalIssue: { type: Type.STRING },
              improvedBullet: { type: Type.STRING },
              whyItHelps: { type: Type.STRING },
            },
            required: ["originalIssue", "improvedBullet", "whyItHelps"],
          },
        },
        sevenDayPlan: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: [
        "engine",
        "skillFitScore",
        "projectRelevanceScore",
        "experienceFitScore",
        "resumeClarityScore",
        "confidenceScore",
        "applyRecommendation",
        "summary",
        "matchedEvidence",
        "missingProofPoints",
        "resumeBulletImprovements",
        "sevenDayPlan",
      ],
    },
  },
  required: [
    "matchScore",
    "matchedSkills",
    "missingSkills",
    "suggestions",
    "suggestedProjects",
    "readinessReport",
  ],
};

function clampScore(value: number) {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.round(value)));
}

function cleanStringArray(value: unknown, maxItems: number) {
  return Array.isArray(value)
    ? value.map((item) => String(item).trim()).filter(Boolean).slice(0, maxItems)
    : [];
}

function normalizeRecommendation(value: unknown) {
  if (value === "APPLY_NOW" || value === "IMPROVE_FIRST" || value === "SKIP_FOR_NOW") {
    return value;
  }

  return "IMPROVE_FIRST";
}

function normalizeReport(result: AnalysisResult): AnalysisResult {
  const report: ReadinessReport = {
    ...result.readinessReport,
    engine: "ai",
    skillFitScore: clampScore(result.readinessReport.skillFitScore),
    projectRelevanceScore: clampScore(result.readinessReport.projectRelevanceScore),
    experienceFitScore: clampScore(result.readinessReport.experienceFitScore),
    resumeClarityScore: clampScore(result.readinessReport.resumeClarityScore),
    confidenceScore: clampScore(result.readinessReport.confidenceScore),
    applyRecommendation: normalizeRecommendation(result.readinessReport.applyRecommendation),
    summary: String(result.readinessReport.summary ?? "").trim(),
    matchedEvidence: cleanStringArray(result.readinessReport.matchedEvidence, 8),
    missingProofPoints: cleanStringArray(result.readinessReport.missingProofPoints, 8),
    sevenDayPlan: cleanStringArray(result.readinessReport.sevenDayPlan, 7),
    resumeBulletImprovements: Array.isArray(result.readinessReport.resumeBulletImprovements)
      ? result.readinessReport.resumeBulletImprovements.slice(0, 5)
      : [],
  };

  return {
    matchScore: clampScore(result.matchScore),
    matchedSkills: cleanStringArray(result.matchedSkills, 12),
    missingSkills: cleanStringArray(result.missingSkills, 12),
    suggestions: cleanStringArray(result.suggestions, 8),
    suggestedProjects: cleanStringArray(result.suggestedProjects, 6),
    readinessReport: report,
  };
}

export function canUseGeminiAnalyzer() {
  return Boolean(process.env.GEMINI_API_KEY);
}

export async function analyzeResumeWithGemini({
  resumeText,
  jobDescription,
  jobTitle,
  companyName,
}: {
  resumeText: string;
  jobDescription: string;
  jobTitle: string | null;
  companyName: string | null;
}): Promise<AnalysisResult> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const model = process.env.GEMINI_ANALYZER_MODEL || "gemini-3-flash-preview";

  const response = await ai.models.generateContent({
    model,
    contents: [
      [
        `Internship title: ${jobTitle ?? "Not provided"}`,
        `Company: ${companyName ?? "Not provided"}`,
        "",
        "Scoring rules:",
        "- Be harsh and realistic, like a Google recruiter screening a competitive internship.",
        "- Count skills marked as beginner, basic, familiar, learning, or exposure as only 30% of full skill credit, not 100%.",
        "- Beginner React.js must not equal production React.js. Basic Git must not equal CI/CD or team Git workflow experience.",
        "- If the resume has no real internship, job, freelance, research, open-source, or production-style experience, cap experienceFitScore at 40.",
        "- Missing bonus/preferred skills must reduce the overall matchScore, not only the missingSkills list.",
        "- Do not award high projectRelevanceScore unless projects prove the exact tools and responsibilities in the job description.",
        "- Do not infer experience from coursework alone. Coursework can support skills, but it is weaker than shipped projects or real work.",
        "- Penalize vague bullets, tool lists without outcomes, and claims without project/work evidence.",
        "",
        "Resume:",
        resumeText,
        "",
        "Internship job description:",
        jobDescription,
      ].join("\n"),
    ],
    config: {
      temperature: 0,
      responseMimeType: "application/json",
      responseSchema: reportSchema,
      systemInstruction:
        "You are InternMatch's internship readiness evaluator and must behave like a strict Google recruiter screening a competitive internship. Score only from evidence in the resume and job description. Do not invent experience or assume unstated skills. Skills described as beginner, basic, familiar, learning, exposure, or similar count as only 30% of full skill credit, not 100%. Beginner React.js must not equal production React.js. Basic Git must not equal CI/CD or team Git workflow experience. If there is no real internship, job, freelance, research, open-source, or production-style experience, experienceFitScore must be 40 or lower. Missing bonus or preferred skills must reduce the overall matchScore. Be harsh and realistic, but give practical student-friendly improvement advice. Return only structured JSON. Set readinessReport.engine to ai.",
    },
  });

  if (!response.text) {
    throw new Error("Gemini analyzer returned an empty response.");
  }

  return normalizeReport(JSON.parse(response.text) as AnalysisResult);
}
