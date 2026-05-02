import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { ReadinessReport } from "../../../types/analysis";

type ResultPageProps = {
  params: Promise<{ id: string }>;
};

function asStringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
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
  const engineLabel = readinessReport?.engine === "ai" ? "AI readiness engine" : "Keyword fallback";
  const recommendation = readinessReport?.applyRecommendation.replaceAll("_", " ") ?? "IMPROVE FIRST";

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

        <section className="grid gap-6 py-10 lg:grid-cols-[0.8fr_1.2fr]">
          <article className="rounded-lg border border-blue-300/20 bg-blue-500/10 p-8">
            <p className="text-sm font-semibold uppercase text-blue-200">
              Match score
            </p>
            <p className="mt-5 text-7xl font-bold text-blue-200">
              {analysis.matchScore}%
            </p>
            <h1 className="mt-6 text-3xl font-semibold">
              {analysis.jobTitle ?? "Internship role"}
            </h1>
            <p className="mt-2 text-slate-400">
              {analysis.companyName ?? "Company not specified"}
            </p>
            {analysis.jobSourceUrl ? (
              <a
                href={analysis.jobSourceUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-block text-sm font-semibold text-blue-200 hover:text-white"
              >
                View job source
              </a>
            ) : null}
            <p className="mt-6 rounded-md border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-blue-100">
              {engineLabel}
            </p>
          </article>

          <article className="rounded-lg border border-white/10 bg-white/[0.04] p-8">
            <h2 className="text-2xl font-semibold">Internship readiness report</h2>
            <p className="mt-4 leading-7 text-slate-400">
              {readinessReport?.summary ??
                "This report compares your resume with the internship description and highlights what to improve before applying."}
            </p>
            <p className="mt-5 inline-flex rounded-md border border-blue-300/20 bg-blue-500/10 px-4 py-2 text-sm font-semibold text-blue-100">
              Recommendation: {recommendation}
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-emerald-400/20 bg-emerald-400/10 p-5">
                <p className="font-semibold text-emerald-200">Matched skills</p>
                <p className="mt-2 text-sm text-slate-300">
                  {matchedSkills.length} skills found
                </p>
              </div>
              <div className="rounded-lg border border-red-400/20 bg-red-500/10 p-5">
                <p className="font-semibold text-red-200">Missing skills</p>
                <p className="mt-2 text-sm text-slate-300">
                  {missingSkills.length} skills to improve
                </p>
              </div>
            </div>
          </article>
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
          <ResultList title="Matched skills" items={matchedSkills} empty="No clear matched skills found yet." />
          <ResultList title="Missing skills" items={missingSkills} empty="No missing skills found from our MVP keyword list." />
          <ResultList title="Resume improvement suggestions" items={suggestions} empty="No suggestions generated." />
          <ResultList title="Suggested projects" items={suggestedProjects} empty="No project suggestions generated." />
        </section>

        {readinessReport ? (
          <section className="mt-6 grid gap-6 lg:grid-cols-2">
            <ResultList
              title="Matched evidence"
              items={readinessReport.matchedEvidence}
              empty="No matched evidence found."
            />
            <ResultList
              title="Missing proof points"
              items={readinessReport.missingProofPoints}
              empty="No missing proof points found."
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
                    <div key={item.improvedBullet} className="rounded-md bg-slate-950 p-4">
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

function ScoreCard({ label, value }: { label: string; value: number }) {
  return (
    <article className="rounded-lg border border-white/10 bg-white/[0.04] p-5">
      <p className="text-sm text-slate-400">{label}</p>
      <p className="mt-3 text-3xl font-semibold text-blue-200">{value}%</p>
    </article>
  );
}

function ResultList({
  title,
  items,
  empty,
}: {
  title: string;
  items: string[];
  empty: string;
}) {
  return (
    <article className="rounded-lg border border-white/10 bg-white/[0.04] p-6">
      <h2 className="text-xl font-semibold">{title}</h2>
      {items.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <li key={item} className="rounded-md bg-slate-950 px-4 py-3 text-sm text-slate-300">
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-slate-500">{empty}</p>
      )}
    </article>
  );
}
