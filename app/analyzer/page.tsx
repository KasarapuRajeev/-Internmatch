import Link from "next/link";
import { redirect } from "next/navigation";
import { AnalyzeForm } from "../../components/analyzer/AnalyzeForm";
import { getCurrentUser } from "../../lib/auth";

export default async function AnalyzerPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-[#030712] px-6 py-8 text-white">
      <div className="mx-auto max-w-6xl">
        <nav className="flex items-center justify-between border-b border-white/10 pb-5">
          <Link href="/dashboard" className="text-xl font-semibold">
            InternMatch
          </Link>
          <Link
            href="/dashboard"
            className="rounded-md border border-white/15 px-4 py-2 text-sm text-slate-200 transition hover:border-blue-300"
          >
            Dashboard
          </Link>
        </nav>

        <section className="py-10">
          <p className="text-sm font-semibold uppercase text-blue-300">
            Resume analyzer
          </p>
          <h1 className="mt-3 text-4xl font-semibold">
            Compare your resume with an internship.
          </h1>
          <p className="mt-4 max-w-2xl text-slate-400">
            Paste your resume and the job description. InternMatch will score
            the fit, show missing skills, and suggest what to improve before
            applying.
          </p>
        </section>

        <section className="rounded-lg border border-white/10 bg-white/[0.04] p-5 md:p-8">
          <AnalyzeForm />
        </section>
      </div>
    </main>
  );
}
