import { GoogleGenAI } from "@google/genai";
import { validateResumeFile } from "./resumeFile";

export async function extractResumeTextWithGemini(file: File) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  validateResumeFile(file);

  const ai = new GoogleGenAI({ apiKey });
  const model = process.env.GEMINI_ANALYZER_MODEL || "gemini-3-flash-preview";
  const buffer = Buffer.from(await file.arrayBuffer());

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        role: "user",
        parts: [
          {
            text:
              "Extract the resume text from this file. Preserve section headings, bullet points, dates, skills, education, and projects. Return plain text only. Do not add commentary.",
          },
          {
            inlineData: {
              mimeType: file.type,
              data: buffer.toString("base64"),
            },
          },
        ],
      },
    ],
    config: {
      temperature: 0,
    },
  });

  const text = response.text?.trim();

  if (!text) {
    throw new Error("Could not extract text from this resume.");
  }

  return text;
}
