import OpenAI from "openai";
import { AnalysisResult, ReadinessReport } from "../../types/analysis";
import { getConsistentRecommendation } from "./recommendation";

const reportSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    matchScore: { type: "integer", minimum: 0, maximum: 100 },
    matchedSkills: { type: "array", items: { type: "string" } },
    partialMatches: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          skill: { type: "string" },
          currentEvidence: { type: "string" },
          gap: { type: "string" },
        },
        required: ["skill", "currentEvidence", "gap"],
      },
    },
    missingSkills: { type: "array", items: { type: "string" } },
    suggestions: { type: "array", items: { type: "string" } },
    suggestedProjects: { type: "array", items: { type: "string" } },
    readinessReport: {
      type: "object",
      additionalProperties: false,
      properties: {
        engine: { type: "string", enum: ["ai"] },
        skillFitScore: { type: "integer", minimum: 0, maximum: 100 },
        projectRelevanceScore: { type: "integer", minimum: 0, maximum: 100 },
        experienceFitScore: { type: "integer", minimum: 0, maximum: 100 },
        resumeClarityScore: { type: "integer", minimum: 0, maximum: 100 },
        confidenceScore: { type: "integer", minimum: 0, maximum: 100 },
        applyRecommendation: {
          type: "string",
          enum: ["APPLY_NOW", "IMPROVE_FIRST", "SKIP_FOR_NOW"],
        },
        summary: { type: "string" },
        matchedEvidence: { type: "array", items: { type: "string" } },
        missingProofPoints: { type: "array", items: { type: "string" } },
        resumeBulletImprovements: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              originalIssue: { type: "string" },
              improvedBullet: { type: "string" },
              whyItHelps: { type: "string" },
            },
            required: ["originalIssue", "improvedBullet", "whyItHelps"],
          },
        },
        sevenDayPlan: { type: "array", items: { type: "string" } },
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
    "partialMatches",
    "missingSkills",
    "suggestions",
    "suggestedProjects",
    "readinessReport",
  ],
} as const;

function clampScore(value: number) {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.round(value)));
}

function cleanStringArray(value: string[], maxItems: number) {
  return value.map((item) => item.trim()).filter(Boolean).slice(0, maxItems);
}

function cleanPartialMatches(value: AnalysisResult["partialMatches"]) {
  return (value ?? [])
    .map((item) => ({
      skill: item.skill.trim(),
      currentEvidence: item.currentEvidence.trim(),
      gap: item.gap.trim(),
    }))
    .filter((item) => item.skill && item.currentEvidence && item.gap)
    .slice(0, 10);
}

function normalizeReport(result: AnalysisResult): AnalysisResult {
  const matchScore = clampScore(result.matchScore);
  const report: ReadinessReport = {
    ...result.readinessReport,
    engine: "ai",
    skillFitScore: clampScore(result.readinessReport.skillFitScore),
    projectRelevanceScore: clampScore(result.readinessReport.projectRelevanceScore),
    experienceFitScore: clampScore(result.readinessReport.experienceFitScore),
    resumeClarityScore: clampScore(result.readinessReport.resumeClarityScore),
    confidenceScore: clampScore(result.readinessReport.confidenceScore),
    applyRecommendation: getConsistentRecommendation(
      matchScore,
      result.readinessReport.applyRecommendation,
    ),
    matchedEvidence: cleanStringArray(result.readinessReport.matchedEvidence, 8),
    missingProofPoints: cleanStringArray(result.readinessReport.missingProofPoints, 8),
    sevenDayPlan: cleanStringArray(result.readinessReport.sevenDayPlan, 7),
    resumeBulletImprovements: result.readinessReport.resumeBulletImprovements.slice(0, 5),
  };

  return {
    matchScore,
    matchedSkills: cleanStringArray(result.matchedSkills, 12),
    partialMatches: cleanPartialMatches(result.partialMatches),
    missingSkills: cleanStringArray(result.missingSkills, 12),
    suggestions: cleanStringArray(result.suggestions, 8),
    suggestedProjects: cleanStringArray(result.suggestedProjects, 6),
    readinessReport: report,
  };
}

export function canUseAiAnalyzer() {
  return Boolean(process.env.OPENAI_API_KEY);
}

export async function analyzeResumeWithAi({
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
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const model = process.env.OPENAI_ANALYZER_MODEL || "gpt-5.5";
  const supportsTemperature = !model.startsWith("gpt-5");

  const response = await client.responses.create({
    model,
    ...(supportsTemperature ? { temperature: 0 } : {}),
    input: [
      {
        role: "system",
        content:
          "You are InternMatch's internship readiness evaluator. Score strictly from evidence in the resume and job description. Do not invent experience. Put only fully proven skills in matchedSkills. Skills marked beginner, basic, familiar, learning, exposure, or similar belong in partialMatches with currentEvidence and gap. Give practical, student-friendly improvement advice.",
      },
      {
        role: "user",
        content: [
          `Internship title: ${jobTitle ?? "Not provided"}`,
          `Company: ${companyName ?? "Not provided"}`,
          "",
          "Resume:",
          resumeText,
          "",
          "Internship job description:",
          jobDescription,
        ].join("\n"),
      },
    ],
    text: {
      format: {
        type: "json_schema",
        name: "internship_readiness_report",
        schema: reportSchema,
        strict: true,
      },
    },
  });

  const output = response.output_text;

  if (!output) {
    throw new Error("AI analyzer returned an empty response.");
  }

  return normalizeReport(JSON.parse(output) as AnalysisResult);
}
