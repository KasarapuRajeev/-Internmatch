import { FeatureCard } from "./FeatureCard";

const features = [
  {
    title: "Match Score Predictor",
    description:
      "Estimate how closely your resume fits an internship before you apply.",
  },
  {
    title: "Resume Analyzer",
    description:
      "Find profile gaps, weak resume signals, and missing role-specific skills.",
  },
  {
    title: "Hidden Internship Finder",
    description:
      "A future workflow for discovering less crowded internship opportunities.",
  },
  {
    title: "Warm Introduction Engine",
    description:
      "A future networking layer for finding people who can refer or guide you.",
  },
  {
    title: "Mock Interview Coach",
    description:
      "A future practice coach for role-specific interview preparation.",
  },
  {
    title: "Deadline Tracker",
    description:
      "Track internship due dates so strong applications are sent on time.",
  },
];

export function FeatureGrid() {
  return (
    <section id="features" className="mx-auto max-w-7xl px-6 pb-24 lg:px-8">
      <div className="mb-10 max-w-3xl">
        <p className="text-sm font-semibold uppercase text-blue-300">
          MVP and roadmap
        </p>
        <h2 className="mt-3 text-3xl font-semibold text-white md:text-4xl">
          Everything students need to apply with focus.
        </h2>
        <p className="mt-4 text-base leading-7 text-slate-400">
          Start with match scoring, resume analysis, and deadlines. Add deeper
          discovery, referrals, and interview practice after the MVP works.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((feature, index) => (
          <FeatureCard
            key={feature.title}
            title={feature.title}
            description={feature.description}
            index={index + 1}
          />
        ))}
      </div>
    </section>
  );
}
