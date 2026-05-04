import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "../../lib/auth";
import { prisma } from "../../lib/prisma";

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const now = new Date();
  const [analysisCount, scoreAverage, deadlineCount, recentAnalyses, upcomingDeadlines] =
    await Promise.all([
      prisma.analysis.count({
        where: { userId: user.id },
      }),
      prisma.analysis.aggregate({
        where: { userId: user.id },
        _avg: { matchScore: true },
      }),
      prisma.deadline.count({
        where: {
          userId: user.id,
          deadlineDate: { gte: now },
        },
      }),
      prisma.analysis.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 4,
        select: {
          id: true,
          jobTitle: true,
          companyName: true,
          matchScore: true,
          createdAt: true,
        },
      }),
      prisma.deadline.findMany({
        where: {
          userId: user.id,
          deadlineDate: { gte: now },
        },
        orderBy: { deadlineDate: "asc" },
        take: 4,
        select: {
          id: true,
          companyName: true,
          jobTitle: true,
          deadlineDate: true,
          status: true,
        },
      }),
    ]);

  const averageScore = Math.round(scoreAverage._avg.matchScore ?? 0);
  const dashboardStats = [
    [
      "Analyses",
      analysisCount.toString(),
      "Resume matches saved in your account.",
    ],
    [
      "Average score",
      analysisCount > 0 ? `${averageScore}%` : "--",
      "Your average internship match score.",
    ],
    [
      "Deadlines",
      deadlineCount.toString(),
      "Upcoming internship dates to track.",
    ],
  ];

  return (
    <main className="min-h-screen bg-[#030712] px-6 py-8 text-white">
      <div className="mx-auto max-w-6xl">
        <nav className="flex items-center justify-between border-b border-white/10 pb-5">
          <Link href="/" className="text-xl font-semibold">
            InternMatch
          </Link>
          <form action="/api/auth/logout" method="post">
            <button className="rounded-md border border-white/15 px-4 py-2 text-sm text-slate-200 transition hover:border-blue-300">
              Log out
            </button>
          </form>
        </nav>

        <section className="py-10">
          <p className="text-sm font-semibold uppercase text-blue-300">
            Student dashboard
          </p>
          <h1 className="mt-3 text-4xl font-semibold">Welcome, {user.name}</h1>
          <p className="mt-4 max-w-2xl text-slate-400">
            Track your internship readiness, review recent AI reports, and keep
            application deadlines in one place.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/analyzer"
              className="rounded-md bg-blue-500 px-5 py-3 text-center font-semibold text-white transition hover:bg-blue-400"
            >
              Analyze Resume
            </Link>
            <Link
              href="/deadlines"
              className="rounded-md border border-white/15 px-5 py-3 text-center font-semibold text-slate-200 transition hover:border-blue-300"
            >
              Track Deadlines
            </Link>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {dashboardStats.map(([label, value, description]) => (
            <article
              key={label}
              className="rounded-lg border border-white/10 bg-white/[0.04] p-6"
            >
              <p className="text-sm text-slate-400">{label}</p>
              <p className="mt-3 text-3xl font-semibold text-white">{value}</p>
              <p className="mt-3 text-sm leading-6 text-slate-500">
                {description}
              </p>
            </article>
          ))}
        </section>

        <section className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-lg border border-white/10 bg-white/[0.04] p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase text-blue-300">
                  Recent reports
                </p>
                <h2 className="mt-2 text-2xl font-semibold">Latest analyses</h2>
              </div>
              <Link
                href="/analyzer"
                className="rounded-md bg-blue-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-400"
              >
                New analysis
              </Link>
            </div>

            <div className="mt-6 space-y-3">
              {recentAnalyses.length > 0 ? (
                recentAnalyses.map((analysis) => (
                  <Link
                    key={analysis.id}
                    href={`/results/${analysis.id}`}
                    className="block rounded-md border border-white/10 bg-[#020817] p-4 transition hover:border-blue-300"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-semibold text-white">
                          {analysis.jobTitle || "Untitled internship"}
                        </p>
                        <p className="mt-1 text-sm text-slate-400">
                          {analysis.companyName || "Company not added"} -{" "}
                          {formatDate(analysis.createdAt)}
                        </p>
                      </div>
                      <span className="rounded-md border border-blue-300/30 bg-blue-500/10 px-3 py-1 text-sm font-semibold text-blue-200">
                        {analysis.matchScore}%
                      </span>
                    </div>
                  </Link>
                ))
              ) : (
                <div className="rounded-md border border-dashed border-white/15 bg-[#020817] p-5 text-sm leading-6 text-slate-400">
                  No reports yet. Start with one resume and one internship role
                  to create your first match score.
                </div>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-white/10 bg-white/[0.04] p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase text-blue-300">
                  Deadlines
                </p>
                <h2 className="mt-2 text-2xl font-semibold">Coming up</h2>
              </div>
              <Link
                href="/deadlines"
                className="rounded-md border border-white/15 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-blue-300"
              >
                Manage
              </Link>
            </div>

            <div className="mt-6 space-y-3">
              {upcomingDeadlines.length > 0 ? (
                upcomingDeadlines.map((deadline) => (
                  <div
                    key={deadline.id}
                    className="rounded-md border border-white/10 bg-[#020817] p-4"
                  >
                    <p className="font-semibold text-white">
                      {deadline.jobTitle}
                    </p>
                    <p className="mt-1 text-sm text-slate-400">
                      {deadline.companyName}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-3 text-sm">
                      <span className="text-blue-200">
                        {formatDate(deadline.deadlineDate)}
                      </span>
                      <span className="rounded-md border border-white/10 px-2 py-1 text-xs font-semibold text-slate-300">
                        {deadline.status}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-md border border-dashed border-white/15 bg-[#020817] p-5 text-sm leading-6 text-slate-400">
                  No upcoming deadlines yet. Add internship dates so you do not
                  miss applications.
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
