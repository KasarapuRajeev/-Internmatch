const allowedMimeTypes = new Set(["image/jpeg", "image/png", "application/pdf"]);
const maxFileSizeBytes = 8 * 1024 * 1024;

export function validateResumeFile(file: File) {
  if (!allowedMimeTypes.has(file.type)) {
    throw new Error("Upload a JPG, PNG, or PDF resume.");
  }

  if (file.size > maxFileSizeBytes) {
    throw new Error("Resume file must be 8MB or smaller.");
  }
}
