import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "../../lib/auth";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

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
            This is your InternMatch home. Next we will add saved analyses,
            match scores, and internship deadlines here.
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
          {[
            ["Analyses", "0", "Resume matches will appear here."],
            ["Average score", "--", "Your match score trend will appear here."],
            ["Deadlines", "0", "Upcoming internship dates will appear here."],
          ].map(([label, value, description]) => (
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
      </div>
    </main>
  );
}
