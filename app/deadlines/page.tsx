import Link from "next/link";
import { redirect } from "next/navigation";
import { DeadlineManager } from "../../components/deadlines/DeadlineManager";
import { getCurrentUser } from "../../lib/auth";
import { prisma } from "../../lib/prisma";
import { DeadlineItem, DeadlineStatus, deadlineStatuses } from "../../types/deadline";

export default async function DeadlinesPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const deadlines = await prisma.deadline.findMany({
    where: { userId: user.id },
    orderBy: { deadlineDate: "asc" },
  });

  const formattedDeadlines: DeadlineItem[] = deadlines.map((deadline) => ({
    id: deadline.id,
    companyName: deadline.companyName,
    jobTitle: deadline.jobTitle,
    applicationUrl: deadline.applicationUrl,
    deadlineDate: deadline.deadlineDate.toISOString(),
    status: deadlineStatuses.includes(deadline.status as DeadlineStatus)
      ? (deadline.status as DeadlineStatus)
      : "SAVED",
    notes: deadline.notes,
  }));

  return (
    <main className="min-h-screen bg-[#030712] px-6 py-8 text-white">
      <div className="mx-auto max-w-6xl">
        <nav className="flex items-center justify-between border-b border-white/10 pb-5">
          <Link href="/dashboard" className="text-xl font-semibold">
            InternMatch
          </Link>
          <div className="flex gap-3">
            <Link
              href="/analyzer"
              className="rounded-md border border-white/15 px-4 py-2 text-sm text-slate-200 transition hover:border-blue-300"
            >
              Analyzer
            </Link>
            <Link
              href="/dashboard"
              className="rounded-md bg-blue-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-400"
            >
              Dashboard
            </Link>
          </div>
        </nav>

        <section className="py-10">
          <p className="text-sm font-semibold uppercase text-blue-300">
            Deadline tracker
          </p>
          <h1 className="mt-3 text-4xl font-semibold">
            Track internship applications before they close.
          </h1>
          <p className="mt-4 max-w-2xl text-slate-400">
            Save companies, roles, dates, links, and application status so you
            do not miss strong opportunities.
          </p>
        </section>

        <DeadlineManager initialDeadlines={formattedDeadlines} />
      </div>
    </main>
  );
}
