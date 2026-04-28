import { NextResponse } from "next/server";
import { getCurrentUser } from "../../../lib/auth";
import { analyzeResumeMatch } from "../../../lib/analyzer/skillMatcher";
import { prisma } from "../../../lib/prisma";

type AnalyzeBody = {
  resumeTitle?: string;
  resumeText?: string;
  jobTitle?: string;
  companyName?: string;
  jobDescription?: string;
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

  const result = analyzeResumeMatch(resumeText, jobDescription);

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
      matchScore: result.matchScore,
      matchedSkills: result.matchedSkills,
      missingSkills: result.missingSkills,
      suggestions: result.suggestions,
      suggestedProjects: result.suggestedProjects,
    },
    select: { id: true },
  });

  return NextResponse.json({ analysisId: analysis.id });
}
