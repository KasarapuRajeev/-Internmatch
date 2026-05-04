import { extractText, getDocumentProxy } from "unpdf";

const minimumUsefulResumeTextLength = 80;

export async function extractTextFromPdf(file: File) {
  const buffer = new Uint8Array(await file.arrayBuffer());
  const pdf = await getDocumentProxy(buffer);
  const result = await extractText(pdf, { mergePages: true });
  const text = result.text.replace(/\s+\n/g, "\n").replace(/[ \t]{2,}/g, " ").trim();

  if (text.length < minimumUsefulResumeTextLength) {
    return null;
  }

  return text;
}
