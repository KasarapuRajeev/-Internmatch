import { NextResponse } from "next/server";
import { getCurrentUser } from "../../../../lib/auth";
import { extractResumeTextWithGemini } from "../../../../lib/resume/geminiOcr";

function getFriendlyExtractionError(error: unknown) {
  const message = error instanceof Error ? error.message : "";

  if (
    message.includes("RESOURCE_EXHAUSTED") ||
    message.includes("quota") ||
    message.includes("429")
  ) {
    return "AI resume extraction quota is temporarily unavailable. Please paste your resume text manually, or try again after your Gemini quota resets.";
  }

  if (message.includes("GEMINI_API_KEY")) {
    return "Gemini API key is not configured. Paste your resume text manually for now.";
  }

  if (message) {
    return message;
  }

  return "Could not extract text from this resume. Paste it manually instead.";
}

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("resume");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Upload a resume file." }, { status: 400 });
  }

  try {
    const resumeText = await extractResumeTextWithGemini(file);

    return NextResponse.json({
      resumeText,
      fileName: file.name,
    });
  } catch (error) {
    console.error("Resume text extraction failed.", error);

    return NextResponse.json(
      {
        error: getFriendlyExtractionError(error),
      },
      { status: 400 },
    );
  }
}
