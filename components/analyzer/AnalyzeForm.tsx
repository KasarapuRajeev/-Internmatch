"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function AnalyzeForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const payload = {
      resumeTitle: String(formData.get("resumeTitle") ?? ""),
      resumeText: String(formData.get("resumeText") ?? ""),
      jobTitle: String(formData.get("jobTitle") ?? ""),
      companyName: String(formData.get("companyName") ?? ""),
      jobDescription: String(formData.get("jobDescription") ?? ""),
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
    <form className="grid gap-6" onSubmit={handleSubmit}>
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

      <div className="grid gap-6 lg:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium text-slate-300">Paste resume text</span>
          <textarea
            name="resumeText"
            required
            minLength={80}
            rows={14}
            className="mt-2 w-full resize-none rounded-md border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-blue-400"
            placeholder="Paste your resume text here..."
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-slate-300">Paste job description</span>
          <textarea
            name="jobDescription"
            required
            minLength={80}
            rows={14}
            className="mt-2 w-full resize-none rounded-md border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-blue-400"
            placeholder="Paste the internship job description here..."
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
