import { NextResponse } from "next/server";
import { getCurrentUser } from "../../../lib/auth";
import { analyzeResumeWithAi, canUseAiAnalyzer } from "../../../lib/analyzer/aiAnalyzer";
import { analyzeResumeWithGemini, canUseGeminiAnalyzer } from "../../../lib/analyzer/geminiAnalyzer";
import { analyzeResumeMatch } from "../../../lib/analyzer/skillMatcher";
import { prisma } from "../../../lib/prisma";

type AnalyzeBody = {
  resumeTitle?: string;
  resumeText?: string;
  jobTitle?: string;
  companyName?: string;
  jobDescription?: string;
  jobSourceUrl?: string;
};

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

  let result = analyzeResumeMatch(resumeText, jobDescription);

  if (canUseGeminiAnalyzer()) {
    try {
      result = await analyzeResumeWithGemini({
        resumeText,
        jobDescription,
        jobTitle,
        companyName,
      });
    } catch (error) {
      console.error("Gemini analyzer failed. Trying OpenAI or keyword fallback.", error);
    }
  } else if (canUseAiAnalyzer()) {
    try {
      result = await analyzeResumeWithAi({
        resumeText,
        jobDescription,
        jobTitle,
        companyName,
      });
    } catch (error) {
      console.error("AI analyzer failed. Falling back to keyword matcher.", error);
    }
  }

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
      readinessReport: result.readinessReport,
    },
    select: { id: true },
  });

  return NextResponse.json({ analysisId: analysis.id });
}
