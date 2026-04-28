"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type AuthMode = "login" | "signup";

type AuthFormProps = {
  mode: AuthMode;
};

const copy = {
  login: {
    title: "Welcome back",
    subtitle: "Log in to continue building your internship strategy.",
    submit: "Log in",
    switchText: "New to InternMatch?",
    switchHref: "/signup",
    switchLabel: "Create an account",
  },
  signup: {
    title: "Create your student account",
    subtitle: "Save resume analyses, match scores, and internship deadlines.",
    submit: "Create account",
    switchText: "Already have an account?",
    switchHref: "/login",
    switchLabel: "Log in",
  },
};

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const content = copy[mode];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const payload =
      mode === "signup"
        ? {
            name: String(formData.get("name") ?? ""),
            email: String(formData.get("email") ?? ""),
            password: String(formData.get("password") ?? ""),
          }
        : {
            email: String(formData.get("email") ?? ""),
            password: String(formData.get("password") ?? ""),
          };

    const response = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = (await response.json()) as { error?: string };

    setIsSubmitting(false);

    if (!response.ok) {
      setError(data.error ?? "Something went wrong. Please try again.");
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-[#030712] px-6 py-10 text-white">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-6xl items-center justify-center">
        <div className="grid w-full overflow-hidden rounded-lg border border-white/10 bg-white/[0.03] shadow-2xl shadow-blue-950/40 lg:grid-cols-[0.95fr_1.05fr]">
          <section className="hidden bg-[linear-gradient(135deg,#020617,#0b3b8f)] p-10 lg:flex lg:flex-col lg:justify-between">
            <Link href="/" className="text-xl font-semibold">
              InternMatch
            </Link>
            <div>
              <p className="text-sm font-semibold uppercase text-blue-200">
                Know your chances
              </p>
              <h1 className="mt-4 text-4xl font-semibold leading-tight">
                Stop guessing. Start applying with a score.
              </h1>
              <p className="mt-5 text-base leading-7 text-blue-100/80">
                Your account keeps every resume analysis and deadline in one
                place.
              </p>
            </div>
            <p className="text-sm text-blue-100/70">
              Built for students who want fewer blind applications.
            </p>
          </section>

          <section className="p-6 sm:p-10">
            <Link href="/" className="text-lg font-semibold text-blue-200 lg:hidden">
              InternMatch
            </Link>

            <div className="mt-8 max-w-md lg:mt-0">
              <h1 className="text-3xl font-semibold">{content.title}</h1>
              <p className="mt-3 text-sm leading-6 text-slate-400">
                {content.subtitle}
              </p>
            </div>

            <form className="mt-8 max-w-md space-y-5" onSubmit={handleSubmit}>
              {mode === "signup" ? (
                <label className="block">
                  <span className="text-sm font-medium text-slate-300">Name</span>
                  <input
                    name="name"
                    required
                    minLength={2}
                    className="mt-2 w-full rounded-md border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-blue-400"
                    placeholder="Your name"
                  />
                </label>
              ) : null}

              <label className="block">
                <span className="text-sm font-medium text-slate-300">Email</span>
                <input
                  name="email"
                  type="email"
                  required
                  className="mt-2 w-full rounded-md border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-blue-400"
                  placeholder="you@example.com"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-300">Password</span>
                <input
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  className="mt-2 w-full rounded-md border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-blue-400"
                  placeholder="Minimum 8 characters"
                />
              </label>

              {error ? (
                <p className="rounded-md border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-md bg-blue-500 px-5 py-3 font-semibold text-white transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? "Please wait..." : content.submit}
              </button>
            </form>

            <p className="mt-6 text-sm text-slate-400">
              {content.switchText}{" "}
              <Link href={content.switchHref} className="font-semibold text-blue-300">
                {content.switchLabel}
              </Link>
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
