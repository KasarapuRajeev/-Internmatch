import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "../../../lib/auth";
import { getConsistentRecommendation } from "../../../lib/analyzer/recommendation";
import { prisma } from "../../../lib/prisma";
import { PartialSkillMatch, ReadinessReport } from "../../../types/analysis";

type ResultPageProps = {
  params: Promise<{ id: string }>;
};

function asStringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function asPartialMatches(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(
    (item): item is PartialSkillMatch =>
      isRecord(item) &&
      typeof item.skill === "string" &&
      typeof item.currentEvidence === "string" &&
      typeof item.gap === "string",
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getReadinessReport(value: unknown): ReadinessReport | null {
  if (!isRecord(value)) {
    return null;
  }

  if (value.engine !== "ai" && value.engine !== "keyword") {
    return null;
  }

  return value as ReadinessReport;
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatRecommendation(value: string) {
  return value.replaceAll("_", " ");
}

function getScoreLabel(score: number) {
  if (score >= 80) {
    return "Strong match";
  }

  if (score >= 60) {
    return "Possible match";
  }

  if (score >= 40) {
    return "Needs work";
  }

  return "High risk";
}

function getScoreTone(score: number) {
  if (score >= 80) {
    return "border-emerald-400/30 bg-emerald-400/10 text-emerald-100";
  }

  if (score >= 60) {
    return "border-blue-300/30 bg-blue-500/10 text-blue-100";
  }

  if (score >= 40) {
    return "border-amber-300/30 bg-amber-400/10 text-amber-100";
  }

  return "border-red-400/30 bg-red-500/10 text-red-100";
}

function getRecommendationTone(recommendation: string) {
  if (recommendation === "APPLY_NOW") {
    return "border-emerald-400/30 bg-emerald-400/10 text-emerald-100";
  }

  if (recommendation === "SKIP_FOR_NOW") {
    return "border-red-400/30 bg-red-500/10 text-red-100";
  }

  return "border-blue-300/30 bg-blue-500/10 text-blue-100";
}

function getProviderLabel(report: ReadinessReport | null) {
  if (report?.analyzerProvider === "openai") {
    return "Analyzer used: OpenAI";
  }

  if (report?.analyzerProvider === "gemini") {
    return "Analyzer used: Gemini backup";
  }

  if (report?.analyzerProvider === "keyword") {
    return "Analyzer used: keyword fallback";
  }

  return report?.engine === "ai" ? "Analyzer used: AI readiness engine" : "Analyzer used: keyword fallback";
}

export default async function ResultPage({ params }: ResultPageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  const analysis = await prisma.analysis.findFirst({
    where: {
      id,
      userId: user.id,
    },
  });

  if (!analysis) {
    notFound();
  }

  const matchedSkills = asStringArray(analysis.matchedSkills);
  const missingSkills = asStringArray(analysis.missingSkills);
  const suggestions = asStringArray(analysis.suggestions);
  const suggestedProjects = asStringArray(analysis.suggestedProjects);
  const readinessReport = getReadinessReport(analysis.readinessReport);
  const partialMatches = asPartialMatches(readinessReport?.partialMatches);
  const engineLabel = getProviderLabel(readinessReport);
  const apiMessages = asStringArray(readinessReport?.apiMessages);
  const recommendation = getConsistentRecommendation(
    analysis.matchScore,
    readinessReport?.applyRecommendation,
  );
  const recommendationLabel = formatRecommendation(recommendation);

  return (
    <main className="min-h-screen bg-[#030712] px-6 py-8 text-white">
      <div className="mx-auto max-w-6xl">
        <nav className="flex items-center justify-between border-b border-white/10 pb-5">
          <Link href="/dashboard" className="text-xl font-semibold">
            InternMatch
          </Link>
          <Link
            href="/analyzer"
            className="rounded-md bg-blue-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-400"
          >
            New analysis
          </Link>
        </nav>

        <section className="py-10">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase text-blue-300">
                Internship readiness report
              </p>
              <h1 className="mt-3 text-4xl font-semibold">
                {analysis.jobTitle ?? "Internship role"}
              </h1>
              <p className="mt-2 text-slate-400">
                {analysis.companyName ?? "Company not specified"} - generated{" "}
                {formatDate(analysis.createdAt)}
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              {analysis.jobSourceUrl ? (
                <a
                  href={analysis.jobSourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-md border border-white/15 px-4 py-2 text-center text-sm font-semibold text-slate-200 transition hover:border-blue-300"
                >
                  View job source
                </a>
              ) : null}
              <Link
                href="/deadlines"
                className="rounded-md border border-white/15 px-4 py-2 text-center text-sm font-semibold text-slate-200 transition hover:border-blue-300"
              >
                Track deadline
              </Link>
            </div>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
            <article className={`rounded-lg border p-8 ${getScoreTone(analysis.matchScore)}`}>
              <p className="text-sm font-semibold uppercase">Match score</p>
              <p className="mt-5 text-7xl font-bold">{analysis.matchScore}%</p>
              <p className="mt-4 text-2xl font-semibold">
                {getScoreLabel(analysis.matchScore)}
              </p>
              <div className="mt-6 h-3 overflow-hidden rounded-full bg-black/30">
                <div
                  className="h-full rounded-full bg-current"
                  style={{ width: `${Math.min(Math.max(analysis.matchScore, 0), 100)}%` }}
                />
              </div>
              <p className="mt-6 rounded-md border border-white/10 bg-slate-950/50 px-4 py-3 text-sm">
                {engineLabel}
              </p>
              {apiMessages.length > 0 ? (
                <div className="mt-3 rounded-md border border-amber-300/20 bg-amber-400/10 px-4 py-3">
                  <p className="text-sm font-semibold">API status</p>
                  <ul className="mt-2 space-y-1 text-sm leading-6">
                    {apiMessages.map((message) => (
                      <li key={message}>{message}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </article>

            <article className="rounded-lg border border-white/10 bg-white/[0.04] p-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm font-semibold uppercase text-blue-300">
                    Recruiter verdict
                  </p>
                  <h2 className="mt-2 text-3xl font-semibold">
                    {recommendationLabel}
                  </h2>
                </div>
                <span
                  className={`rounded-md border px-4 py-2 text-sm font-semibold ${getRecommendationTone(recommendation)}`}
                >
                  {recommendationLabel}
                </span>
              </div>

              <p className="mt-5 leading-7 text-slate-400">
                {readinessReport?.summary ??
                  "This report compares your resume with the internship description and highlights what to improve before applying."}
              </p>
              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <SummaryMetric
                  label="Strong matches"
                  value={matchedSkills.length}
                  description="fully proven"
                  tone="success"
                />
                <SummaryMetric
                  label="Partial matches"
                  value={partialMatches.length}
                  description="need stronger proof"
                  tone="warning"
                />
                <SummaryMetric
                  label="Missing skills"
                  value={missingSkills.length}
                  description="skills to improve"
                  tone="danger"
                />
              </div>
            </article>
          </div>
        </section>

        {readinessReport ? (
          <section className="mb-6 grid gap-4 md:grid-cols-5">
            <ScoreCard label="Skill fit" value={readinessReport.skillFitScore} />
            <ScoreCard label="Projects" value={readinessReport.projectRelevanceScore} />
            <ScoreCard label="Experience" value={readinessReport.experienceFitScore} />
            <ScoreCard label="Resume clarity" value={readinessReport.resumeClarityScore} />
            <ScoreCard label="Confidence" value={readinessReport.confidenceScore} />
          </section>
        ) : null}

        <section className="grid gap-6 lg:grid-cols-2">
          <ResultList
            title="Strong matches"
            items={matchedSkills}
            empty="No fully proven skills found yet."
            tone="success"
          />
          <PartialMatchList
            title="Partial matches"
            items={partialMatches}
            empty="No partial matches found."
          />
          <ResultList
            title="Missing skills"
            items={missingSkills}
            empty="No missing skills found from our MVP keyword list."
            tone="danger"
          />
          <ResultList
            title="Resume improvement suggestions"
            items={suggestions}
            empty="No suggestions generated."
          />
          <ResultList
            title="Suggested projects"
            items={suggestedProjects}
            empty="No project suggestions generated."
          />
        </section>

        {readinessReport ? (
          <section className="mt-6 grid gap-6 lg:grid-cols-2">
            <ResultList
              title="Matched evidence"
              items={readinessReport.matchedEvidence}
              empty="No matched evidence found."
              tone="success"
            />
            <ResultList
              title="Missing proof points"
              items={readinessReport.missingProofPoints}
              empty="No missing proof points found."
              tone="danger"
            />
            <ResultList
              title="7-day improvement plan"
              items={readinessReport.sevenDayPlan}
              empty="No improvement plan generated."
            />
            <article className="rounded-lg border border-white/10 bg-white/[0.04] p-6">
              <h2 className="text-xl font-semibold">Resume bullet upgrades</h2>
              {readinessReport.resumeBulletImprovements.length > 0 ? (
                <div className="mt-4 space-y-4">
                  {readinessReport.resumeBulletImprovements.map((item) => (
                    <div key={item.improvedBullet} className="rounded-md border border-white/10 bg-slate-950 p-4">
                      <p className="text-sm font-semibold text-red-200">{item.originalIssue}</p>
                      <p className="mt-3 text-sm text-white">{item.improvedBullet}</p>
                      <p className="mt-2 text-sm leading-6 text-slate-500">{item.whyItHelps}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-500">No bullet upgrades generated.</p>
              )}
            </article>
          </section>
        ) : null}
      </div>
    </main>
  );
}

function SummaryMetric({
  label,
  value,
  description,
  tone,
}: {
  label: string;
  value: number;
  description: string;
  tone: "success" | "warning" | "danger";
}) {
  const toneClass =
    tone === "success"
      ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-200"
      : tone === "warning"
        ? "border-amber-300/20 bg-amber-400/10 text-amber-100"
      : "border-red-400/20 bg-red-500/10 text-red-200";

  return (
    <div className={`rounded-lg border p-5 ${toneClass}`}>
      <p className="font-semibold">{label}</p>
      <p className="mt-2 text-sm text-slate-300">
        {value} {description}
      </p>
    </div>
  );
}

function PartialMatchList({
  title,
  items,
  empty,
}: {
  title: string;
  items: PartialSkillMatch[];
  empty: string;
}) {
  return (
    <article className="rounded-lg border border-white/10 bg-white/[0.04] p-6">
      <h2 className="text-xl font-semibold">{title}</h2>
      {items.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <li
              key={`${item.skill}-${item.currentEvidence}`}
              className="rounded-md border border-amber-300/20 bg-amber-400/10 px-4 py-3 text-sm leading-6 text-slate-300"
            >
              <p className="font-semibold text-amber-100">{item.skill}</p>
              <p className="mt-2 text-slate-300">{item.currentEvidence}</p>
              <p className="mt-2 text-slate-400">{item.gap}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-slate-500">{empty}</p>
      )}
    </article>
  );
}

function ScoreCard({ label, value }: { label: string; value: number }) {
  const clampedValue = Math.min(Math.max(value, 0), 100);

  return (
    <article className="rounded-lg border border-white/10 bg-white/[0.04] p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-400">{label}</p>
        <p className="text-2xl font-semibold text-blue-200">{value}%</p>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-950">
        <div
          className="h-full rounded-full bg-blue-300"
          style={{ width: `${clampedValue}%` }}
        />
      </div>
    </article>
  );
}

function ResultList({
  title,
  items,
  empty,
  tone = "neutral",
}: {
  title: string;
  items: string[];
  empty: string;
  tone?: "neutral" | "success" | "danger";
}) {
  const markerClass =
    tone === "success"
      ? "bg-emerald-300"
      : tone === "danger"
        ? "bg-red-300"
        : "bg-blue-300";

  return (
    <article className="rounded-lg border border-white/10 bg-white/[0.04] p-6">
      <h2 className="text-xl font-semibold">{title}</h2>
      {items.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <li
              key={item}
              className="flex gap-3 rounded-md border border-white/10 bg-slate-950 px-4 py-3 text-sm leading-6 text-slate-300"
            >
              <span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${markerClass}`} />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-slate-500">{empty}</p>
      )}
    </article>
  );
}
