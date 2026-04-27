import Link from "next/link";

const scoreRows = [
  { label: "Skills match", value: 84 },
  { label: "Project fit", value: 72 },
  { label: "Resume clarity", value: 91 },
];

export function HeroSection() {
  return (
    <section className="relative mx-auto grid max-w-7xl gap-12 px-6 py-20 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-28">
      <div className="flex flex-col justify-center">
        <div className="mb-6 w-fit rounded-md border border-blue-300/30 bg-blue-400/10 px-4 py-2 text-sm font-medium text-blue-100">
          AI-powered internship readiness for students
        </div>

        <h1 className="max-w-4xl text-5xl font-semibold leading-[1.04] text-white md:text-6xl lg:text-7xl">
          Know your chances before you apply
        </h1>

        <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300 md:text-xl">
          It&apos;s like a credit score — but for internship applications.
        </p>

        <div className="mt-9 flex flex-col gap-4 sm:flex-row">
          <Link
            href="/analyzer"
            className="rounded-md bg-blue-500 px-6 py-3 text-center text-base font-semibold text-white shadow-[0_0_34px_rgba(37,99,235,0.45)] transition hover:bg-blue-400"
          >
            Analyze Resume
          </Link>
          <a
            href="#demo"
            className="rounded-md border border-white/20 bg-white/5 px-6 py-3 text-center text-base font-semibold text-white transition hover:border-blue-200/60 hover:bg-white/10"
          >
            View Demo
          </a>
        </div>
      </div>

      <div id="demo" className="relative flex items-center justify-center">
        <div className="w-full max-w-xl rounded-lg border border-white/15 bg-slate-950/80 p-5 shadow-2xl shadow-blue-950/50">
          <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-4">
            <div>
              <p className="text-sm text-slate-400">Internship match report</p>
              <h2 className="mt-1 text-xl font-semibold text-white">
                Product Design Intern
              </h2>
            </div>
            <div className="rounded-lg bg-blue-500/15 px-4 py-3 text-right">
              <p className="text-xs uppercase text-blue-200">Score</p>
              <p className="text-3xl font-bold text-blue-300">82%</p>
            </div>
          </div>

          <div className="space-y-4">
            {scoreRows.map((row) => (
              <div key={row.label}>
                <div className="mb-2 flex justify-between text-sm">
                  <span className="text-slate-300">{row.label}</span>
                  <span className="text-slate-400">{row.value}%</span>
                </div>
                <div className="h-2 rounded-md bg-slate-800">
                  <div
                    className="h-2 rounded-md bg-blue-400"
                    style={{ width: `${row.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-emerald-400/20 bg-emerald-400/10 p-4">
              <p className="text-sm font-semibold text-emerald-200">
                Matched skills
              </p>
              <p className="mt-2 text-sm text-slate-300">
                Figma, research, wireframes
              </p>
            </div>
            <div className="rounded-lg border border-blue-300/20 bg-blue-400/10 p-4">
              <p className="text-sm font-semibold text-blue-100">
                Improve next
              </p>
              <p className="mt-2 text-sm text-slate-300">
                Add one shipped case study
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
