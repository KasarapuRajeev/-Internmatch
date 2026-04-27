type FeatureCardProps = {
  title: string;
  description: string;
  index: number;
};

export function FeatureCard({ title, description, index }: FeatureCardProps) {
  return (
    <article className="rounded-lg border border-white/10 bg-white/[0.04] p-6 transition hover:border-blue-300/50 hover:bg-blue-500/[0.08]">
      <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-lg border border-blue-300/30 bg-blue-500/15 text-sm font-bold text-blue-200">
        {String(index).padStart(2, "0")}
      </div>
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      <p className="mt-3 text-sm leading-6 text-slate-400">{description}</p>
    </article>
  );
}
