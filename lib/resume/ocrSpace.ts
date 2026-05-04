const minimumUsefulResumeTextLength = 80;

type OcrSpaceParsedResult = {
  ParsedText?: string;
  ErrorMessage?: string | string[];
};

type OcrSpaceResponse = {
  OCRExitCode?: number;
  IsErroredOnProcessing?: boolean;
  ErrorMessage?: string | string[];
  ParsedResults?: OcrSpaceParsedResult[];
};

function formatOcrSpaceError(error: string | string[] | undefined) {
  if (Array.isArray(error)) {
    return error.join(" ");
  }

  return error;
}

export function hasOcrSpaceKey() {
  return Boolean(process.env.OCR_SPACE_API_KEY);
}

export async function extractResumeTextWithOcrSpace(file: File) {
  const apiKey = process.env.OCR_SPACE_API_KEY;

  if (!apiKey) {
    throw new Error("OCR_SPACE_API_KEY is not configured.");
  }

  const formData = new FormData();
  formData.append("apikey", apiKey);
  formData.append("language", "eng");
  formData.append("isOverlayRequired", "false");
  formData.append("scale", "true");
  formData.append("OCREngine", "2");
  formData.append("file", file, file.name);

  const response = await fetch("https://api.ocr.space/parse/image", {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`OCR.space request failed with status ${response.status}.`);
  }

  const data = (await response.json()) as OcrSpaceResponse;
  const errorMessage =
    formatOcrSpaceError(data.ErrorMessage) ||
    formatOcrSpaceError(data.ParsedResults?.find((result) => result.ErrorMessage)?.ErrorMessage);

  if (data.IsErroredOnProcessing || errorMessage) {
    throw new Error(errorMessage || "OCR.space could not read this resume.");
  }

  const text = data.ParsedResults?.map((result) => result.ParsedText ?? "")
    .join("\n")
    .replace(/\s+\n/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();

  if (!text || text.length < minimumUsefulResumeTextLength) {
    throw new Error("OCR.space could not extract enough resume text.");
  }

  return text;
}
