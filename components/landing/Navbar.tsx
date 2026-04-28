import Link from "next/link";

const navItems = [
  { label: "Features", href: "#features" },
  { label: "Demo", href: "#demo" },
  { label: "Roadmap", href: "#features" },
];

export function Navbar() {
  return (
    <header className="relative z-10 border-b border-white/10 bg-black/20">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-8">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-400/40 bg-blue-500/15 text-sm font-bold text-blue-200">
            IM
          </span>
          <span className="text-xl font-semibold text-white">InternMatch</span>
        </Link>

        <div className="hidden items-center gap-8 text-sm text-slate-300 md:flex">
          {navItems.map((item) => (
            <a key={item.label} href={item.href} className="transition hover:text-white">
              {item.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="hidden text-sm font-semibold text-slate-300 transition hover:text-white sm:inline"
          >
            Login
          </Link>
          <Link
            href="/signup"
            className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-blue-100"
          >
            Sign up
          </Link>
        </div>
      </nav>
    </header>
  );
}
