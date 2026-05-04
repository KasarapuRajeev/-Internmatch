"use client";

import { FormEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export function AnalyzeForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [resumeFileName, setResumeFileName] = useState("");
  const [resumeExtractionMethod, setResumeExtractionMethod] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [jobSourceUrl, setJobSourceUrl] = useState("");
  const [isExtractingResume, setIsExtractingResume] = useState(false);
  const [isFetchingJob, setIsFetchingJob] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleResumeUpload(file: File | undefined) {
    if (!file) {
      return;
    }

    setError("");
    setResumeFileName("");
    setResumeExtractionMethod("");
    setIsExtractingResume(true);

    const uploadData = new FormData();
    uploadData.append("resume", file);

    const response = await fetch("/api/resume/extract", {
      method: "POST",
      body: uploadData,
    });

    const data = (await response.json()) as {
      resumeText?: string;
      fileName?: string;
      extractionMethod?: string;
      error?: string;
    };

    setIsExtractingResume(false);

    if (!response.ok || !data.resumeText) {
      setError(data.error ?? "Could not extract text from this resume. Paste it manually instead.");
      return;
    }

    setResumeText(data.resumeText);
    setResumeFileName(data.fileName ?? file.name);
    setResumeExtractionMethod(data.extractionMethod ?? "Resume text extraction");
  }

  async function handleFetchJob() {
    const form = formRef.current;

    if (!form) {
      return;
    }

    setError("");
    setJobSourceUrl("");
    setIsFetchingJob(true);

    const formData = new FormData(form);
    const response = await fetch("/api/jobs/fetch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        companyName: String(formData.get("companyName") ?? ""),
        jobTitle: String(formData.get("jobTitle") ?? ""),
        jobUrl: String(formData.get("jobUrl") ?? ""),
      }),
    });

    const data = (await response.json()) as {
      jobDescription?: string;
      sourceUrl?: string;
      error?: string;
    };

    setIsFetchingJob(false);

    if (!response.ok || !data.jobDescription) {
      setError(data.error ?? "Could not fetch this job description. Paste it manually instead.");
      return;
    }

    setJobDescription(data.jobDescription);
    setJobSourceUrl(data.sourceUrl ?? "");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const payload = {
      resumeTitle: String(formData.get("resumeTitle") ?? ""),
      resumeText,
      jobTitle: String(formData.get("jobTitle") ?? ""),
      companyName: String(formData.get("companyName") ?? ""),
      jobDescription,
      jobSourceUrl,
    };

    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = (await response.json()) as { analysisId?: string; error?: string };
    setIsSubmitting(false);

    if (!response.ok || !data.analysisId) {
      setError(data.error ?? "Could not analyze this application.");
      return;
    }

    router.push(`/results/${data.analysisId}`);
  }

  return (
    <form ref={formRef} className="grid gap-6" onSubmit={handleSubmit}>
      <div className="grid gap-4 lg:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium text-slate-300">Resume title</span>
          <input
            name="resumeTitle"
            className="mt-2 w-full rounded-md border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-blue-400"
            placeholder="My software internship resume"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-slate-300">Company name</span>
          <input
            name="companyName"
            className="mt-2 w-full rounded-md border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-blue-400"
            placeholder="Google, Microsoft, startup..."
          />
        </label>
      </div>

      <label className="block">
        <span className="text-sm font-medium text-slate-300">Internship title</span>
        <input
          name="jobTitle"
          className="mt-2 w-full rounded-md border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-blue-400"
          placeholder="Frontend Intern, Data Analyst Intern..."
        />
      </label>

      <section className="rounded-lg border border-blue-300/20 bg-blue-500/10 p-5">
        <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
          <label className="block">
            <span className="text-sm font-medium text-slate-300">Job URL optional</span>
            <input
              name="jobUrl"
              type="url"
              className="mt-2 w-full rounded-md border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-blue-400"
              placeholder="https://company.com/careers/software-intern"
            />
          </label>
          <button
            type="button"
            onClick={handleFetchJob}
            disabled={isFetchingJob}
            className="rounded-md bg-white px-5 py-3 font-semibold text-slate-950 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isFetchingJob ? "Fetching JD..." : "Fetch JD"}
          </button>
        </div>
        <p className="mt-3 text-sm leading-6 text-blue-100/80">
          Add a job URL for best results, or enter company and internship title
          above and InternMatch will search for the job description.
        </p>
        {jobSourceUrl ? (
          <a
            href={jobSourceUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-block text-sm font-semibold text-blue-200 hover:text-white"
          >
            Source: {jobSourceUrl}
          </a>
        ) : null}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="block">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <span className="text-sm font-medium text-slate-300">Resume text</span>
            <label className="inline-flex cursor-pointer items-center justify-center rounded-md border border-white/15 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-blue-300">
              {isExtractingResume ? "Extracting..." : "Upload Resume"}
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                className="hidden"
                disabled={isExtractingResume}
                onChange={(event) => handleResumeUpload(event.target.files?.[0])}
              />
            </label>
          </div>
          {resumeFileName ? (
            <p className="mt-2 text-xs text-blue-200">
              Extracted from {resumeFileName}
              {resumeExtractionMethod ? ` using ${resumeExtractionMethod}` : ""}
            </p>
          ) : null}
          <textarea
            name="resumeText"
            required
            minLength={80}
            rows={14}
            value={resumeText}
            onChange={(event) => setResumeText(event.target.value)}
            className="mt-2 w-full resize-none rounded-md border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-blue-400"
            placeholder="Upload a resume or paste your resume text here..."
          />
        </div>

        <label className="block">
          <span className="text-sm font-medium text-slate-300">Paste job description</span>
          <textarea
            name="jobDescription"
            required
            minLength={80}
            rows={14}
            value={jobDescription}
            onChange={(event) => setJobDescription(event.target.value)}
            className="mt-2 w-full resize-none rounded-md border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-blue-400"
            placeholder="Fetch the job description or paste it manually here..."
          />
        </label>
      </div>

      {error ? (
        <p className="rounded-md border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-md bg-blue-500 px-5 py-3 font-semibold text-white transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-60 md:w-fit md:px-8"
      >
        {isSubmitting ? "Analyzing..." : "Analyze Match"}
      </button>
    </form>
  );
}
