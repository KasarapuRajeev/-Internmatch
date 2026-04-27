import { FeatureGrid } from "../components/landing/FeatureGrid";
import { HeroSection } from "../components/landing/HeroSection";
import { Navbar } from "../components/landing/Navbar";

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#030712] text-white">
      <div className="absolute inset-x-0 top-0 -z-10 h-[720px] bg-[linear-gradient(135deg,#020617_0%,#07111f_38%,#0b3b8f_100%)]" />
      <div className="absolute inset-x-0 top-0 -z-10 h-[720px] bg-[radial-gradient(circle_at_top,#0f7cff55,transparent_38%)]" />

      <Navbar />
      <HeroSection />
      <FeatureGrid />

      <footer className="border-t border-white/10 px-6 py-8 text-center text-sm text-slate-500">
        © 2026 InternMatch. Built for students applying smarter.
      </footer>
    </main>
  );
}
