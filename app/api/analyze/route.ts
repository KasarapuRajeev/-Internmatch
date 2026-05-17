import { NextResponse } from "next/server";
import { getCurrentUser } from "../../../lib/auth";
import { analyzeResumeWithAi, canUseAiAnalyzer } from "../../../lib/analyzer/aiAnalyzer";
import { analyzeResumeWithGemini, canUseGeminiAnalyzer } from "../../../lib/analyzer/geminiAnalyzer";
import { analyzeResumeMatch } from "../../../lib/analyzer/skillMatcher";
import { prisma } from "../../../lib/prisma";
import { AnalysisResult } from "../../../types/analysis";

type AnalyzeBody = {
  resumeTitle?: string;
  resumeText?: string;
  jobTitle?: string;
  companyName?: string;
  jobDescription?: string;
  jobSourceUrl?: string;
};

type AnalyzerProvider = "openai" | "gemini" | "keyword";

function extractApiErrorText(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  const jsonStart = message.indexOf("{");
  const jsonEnd = message.lastIndexOf("}");

  if (jsonStart >= 0 && jsonEnd > jsonStart) {
    try {
      const parsed = JSON.parse(message.slice(jsonStart, jsonEnd + 1)) as {
        error?: { message?: string; status?: string; code?: number };
      };

      if (parsed.error?.message) {
        return parsed.error.message;
      }
    } catch {
      return message;
    }
  }

  return message;
}

function getErrorMessage(error: unknown) {
  const message =
    typeof error === "object" &&
    error !== null &&
    "error" in error &&
    typeof (error as { error?: { message?: unknown } }).error?.message === "string"
      ? (error as { error: { message: string } }).error.message
      : extractApiErrorText(error);
  const lowerMessage = message.toLowerCase();
  const status = typeof error === "object" && error !== null && "status" in error
    ? Number((error as { status?: unknown }).status)
    : null;

  if (
    lowerMessage.includes("429") ||
    lowerMessage.includes("quota") ||
    lowerMessage.includes("insufficient_quota") ||
    lowerMessage.includes("resource_exhausted") ||
    lowerMessage.includes("billing")
  ) {
    return "quota or billing limit reached";
  }

  if (
    status === 503 ||
    lowerMessage.includes("high demand") ||
    lowerMessage.includes("temporarily unavailable") ||
    lowerMessage.includes("unavailable")
  ) {
    return "temporary service overload. Try again later";
  }

  if (lowerMessage.includes("api key") || lowerMessage.includes("unauthorized")) {
    return "API key problem";
  }

  if (lowerMessage.includes("rate")) {
    return "rate limit reached";
  }

  return "request failed";
}

function attachAnalyzerMetadata(
  result: AnalysisResult,
  provider: AnalyzerProvider,
  apiMessages: string[],
): AnalysisResult {
  return {
    ...result,
    readinessReport: {
      ...result.readinessReport,
      analyzerProvider: provider,
      apiMessages,
    },
  };
}

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }

  const body = (await request.json()) as AnalyzeBody;
  const resumeText = body.resumeText?.trim() ?? "";
  const jobDescription = body.jobDescription?.trim() ?? "";
  const resumeTitle = body.resumeTitle?.trim() || "Resume analysis";
  const jobTitle = body.jobTitle?.trim() || null;
  const companyName = body.companyName?.trim() || null;
  const jobSourceUrl = body.jobSourceUrl?.trim() || null;

  if (resumeText.length < 80) {
    return NextResponse.json(
      { error: "Paste at least 80 characters of resume text." },
      { status: 400 },
    );
  }

  if (jobDescription.length < 80) {
    return NextResponse.json(
      { error: "Paste at least 80 characters of job description." },
      { status: 400 },
    );
  }

  let result: AnalysisResult | null = null;
  let analyzerProvider: AnalyzerProvider = "keyword";
  const apiMessages: string[] = [];

  if (canUseAiAnalyzer()) {
    try {
      result = await analyzeResumeWithAi({
        resumeText,
        jobDescription,
        jobTitle,
        companyName,
      });
      analyzerProvider = "openai";
    } catch (error) {
      const message = `OpenAI failed: ${getErrorMessage(error)}.`;
      apiMessages.push(message);
      console.error(`${message} Trying Gemini backup.`, error);
    }
  } else {
    apiMessages.push("OpenAI skipped: OPENAI_API_KEY is not configured.");
  }

  if (!result && canUseGeminiAnalyzer()) {
    try {
      result = await analyzeResumeWithGemini({
        resumeText,
        jobDescription,
        jobTitle,
        companyName,
      });
      analyzerProvider = "gemini";
    } catch (error) {
      const message = `Gemini failed: ${getErrorMessage(error)}.`;
      apiMessages.push(message);
      console.error(`${message} Falling back to keyword matcher.`, error);
    }
  } else if (!result) {
    apiMessages.push("Gemini skipped: GEMINI_API_KEY is not configured.");
  }

  if (!result) {
    result = analyzeResumeMatch(resumeText, jobDescription);
    analyzerProvider = "keyword";
    apiMessages.push("Keyword fallback used because AI analysis was unavailable.");
  }

  result = attachAnalyzerMetadata(result, analyzerProvider, apiMessages);

  const resume = await prisma.resume.create({
    data: {
      userId: user.id,
      title: resumeTitle,
      contentText: resumeText,
      sourceType: "PASTE",
    },
    select: { id: true },
  });

  const analysis = await prisma.analysis.create({
    data: {
      userId: user.id,
      resumeId: resume.id,
      jobTitle,
      companyName,
      jobDescription,
      jobSourceUrl,
      matchScore: result.matchScore,
      matchedSkills: result.matchedSkills,
      missingSkills: result.missingSkills,
      suggestions: result.suggestions,
      suggestedProjects: result.suggestedProjects,
      readinessReport: {
        ...result.readinessReport,
        partialMatches: result.partialMatches ?? [],
      },
    },
    select: { id: true },
  });

  return NextResponse.json({ analysisId: analysis.id });
}
