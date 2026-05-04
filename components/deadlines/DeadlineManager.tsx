"use client";

import { FormEvent, useState } from "react";
import { DeadlineItem, DeadlineStatus, deadlineStatuses } from "../../types/deadline";

type DeadlineManagerProps = {
  initialDeadlines: DeadlineItem[];
};

export function DeadlineManager({ initialDeadlines }: DeadlineManagerProps) {
  const [deadlines, setDeadlines] = useState(initialDeadlines);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const upcomingCount = deadlines.filter((deadline) => getDaysUntil(deadline.deadlineDate) >= 0).length;
  const submittedCount = deadlines.filter((deadline) => deadline.status === "APPLIED").length;
  const urgentCount = deadlines.filter((deadline) => {
    const daysUntil = getDaysUntil(deadline.deadlineDate);

    return daysUntil >= 0 && daysUntil <= 3 && deadline.status !== "APPLIED";
  }).length;

  async function refreshDeadlines() {
    const response = await fetch("/api/deadlines");
    const data = (await response.json()) as { deadlines: DeadlineItem[] };
    setDeadlines(data.deadlines);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = {
      companyName: String(formData.get("companyName") ?? ""),
      jobTitle: String(formData.get("jobTitle") ?? ""),
      applicationUrl: String(formData.get("applicationUrl") ?? ""),
      deadlineDate: String(formData.get("deadlineDate") ?? ""),
      notes: String(formData.get("notes") ?? ""),
    };

    const response = await fetch("/api/deadlines", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = (await response.json()) as { error?: string };
    setIsSubmitting(false);

    if (!response.ok) {
      setError(data.error ?? "Could not save this deadline.");
      return;
    }

    form.reset();
    await refreshDeadlines();
  }

  async function updateStatus(id: string, status: DeadlineStatus) {
    await fetch(`/api/deadlines/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await refreshDeadlines();
  }

  async function updateDeadline(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    await fetch(`/api/deadlines/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        companyName: String(formData.get("companyName") ?? ""),
        jobTitle: String(formData.get("jobTitle") ?? ""),
        applicationUrl: String(formData.get("applicationUrl") ?? ""),
        deadlineDate: String(formData.get("deadlineDate") ?? ""),
        notes: String(formData.get("notes") ?? ""),
      }),
    });
    setEditingId(null);
    await refreshDeadlines();
  }

  async function deleteDeadline(id: string) {
    const confirmed = window.confirm("Delete this deadline?");

    if (!confirmed) {
      return;
    }

    await fetch(`/api/deadlines/${id}`, { method: "DELETE" });
    await refreshDeadlines();
  }

  return (
    <div className="grid gap-8">
      <section className="grid gap-4 md:grid-cols-3">
        <DeadlineStat label="Tracked" value={deadlines.length} description="total opportunities" />
        <DeadlineStat label="Urgent" value={urgentCount} description="due in 3 days" tone="warning" />
        <DeadlineStat label="Applied" value={submittedCount} description="applications sent" tone="success" />
      </section>

      <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
        <section className="rounded-lg border border-white/10 bg-white/[0.04] p-5 md:p-6">
          <div className="border-b border-white/10 pb-4">
            <p className="text-sm font-semibold uppercase text-blue-300">Add opportunity</p>
            <h2 className="mt-2 text-2xl font-semibold">Save a deadline</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Store the role, application link, final date, and notes before you
              start applying.
            </p>
          </div>
          <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
            <Field label="Company name" name="companyName" placeholder="Google" required />
            <Field label="Internship title" name="jobTitle" placeholder="Frontend Intern" required />
            <Field label="Application URL" name="applicationUrl" placeholder="https://..." />
            <Field label="Deadline date" name="deadlineDate" type="date" required />
            <label className="block">
              <span className="text-sm font-medium text-slate-300">Notes</span>
              <textarea
                name="notes"
                rows={4}
                className="mt-2 w-full resize-none rounded-md border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-blue-400"
                placeholder="Referral, resume version, application notes..."
              />
            </label>

            {error ? (
              <p className="rounded-md border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                {error}
              </p>
            ) : null}

            <button
              disabled={isSubmitting}
              className="w-full rounded-md bg-blue-500 px-5 py-3 font-semibold text-white transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Saving..." : "Save Deadline"}
            </button>
          </form>
        </section>

      <section className="rounded-lg border border-white/10 bg-white/[0.04] p-5 md:p-6">
        <div className="flex flex-col gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase text-blue-300">Pipeline</p>
            <h2 className="mt-2 text-2xl font-semibold">Upcoming deadlines</h2>
          </div>
          <p className="text-sm text-slate-400">
            {upcomingCount} active {upcomingCount === 1 ? "deadline" : "deadlines"}
          </p>
        </div>
        {deadlines.length === 0 ? (
          <p className="mt-5 rounded-md border border-white/10 bg-slate-950 px-4 py-5 text-sm text-slate-400">
            No deadlines yet. Add the first internship you want to track.
          </p>
        ) : (
          <div className="mt-5 space-y-4">
            {deadlines.map((deadline) =>
              editingId === deadline.id ? (
                <EditDeadlineForm
                  key={deadline.id}
                  deadline={deadline}
                  onCancel={() => setEditingId(null)}
                  onSubmit={updateDeadline}
                />
              ) : (
                <article key={deadline.id} className="rounded-lg border border-white/10 bg-slate-950 p-4">
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-lg font-semibold text-white">{deadline.jobTitle}</p>
                        <span className={`rounded-md border px-2 py-1 text-xs font-semibold ${getStatusClass(deadline.status)}`}>
                          {formatStatus(deadline.status)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-400">{deadline.companyName}</p>
                      <div className="mt-3 flex flex-wrap gap-2 text-sm">
                        <span className={`rounded-md border px-3 py-1 ${getUrgencyClass(deadline.deadlineDate)}`}>
                          {formatDeadline(deadline.deadlineDate)}
                        </span>
                        <span className="rounded-md border border-white/10 bg-white/[0.04] px-3 py-1 text-slate-300">
                          Due {formatDate(deadline.deadlineDate)}
                        </span>
                      </div>
                      {deadline.applicationUrl ? (
                        <a
                          href={deadline.applicationUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 inline-block text-sm font-semibold text-blue-300 hover:text-blue-200"
                        >
                          Open application
                        </a>
                      ) : null}
                      {deadline.notes ? (
                        <p className="mt-3 text-sm leading-6 text-slate-500">{deadline.notes}</p>
                      ) : null}
                    </div>

                    <div className="flex flex-col gap-3 md:min-w-44">
                      <select
                        value={deadline.status}
                        onChange={(event) => updateStatus(deadline.id, event.target.value as DeadlineStatus)}
                        className="rounded-md border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none transition focus:border-blue-400"
                      >
                        {deadlineStatuses.map((status) => (
                          <option key={status} value={status}>
                            {formatStatus(status)}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => setEditingId(deadline.id)}
                        className="rounded-md border border-white/10 px-3 py-2 text-sm text-slate-200 hover:border-blue-300"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => deleteDeadline(deadline.id)}
                        className="rounded-md border border-red-400/20 px-3 py-2 text-sm text-red-200 hover:border-red-300"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              ),
            )}
          </div>
        )}
      </section>
      </div>
    </div>
  );
}

function getDaysUntil(deadlineDate: string) {
  const deadline = new Date(deadlineDate);
  deadline.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return Math.ceil((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function formatDate(deadlineDate: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(deadlineDate));
}

function formatDeadline(deadlineDate: string) {
  const daysUntil = getDaysUntil(deadlineDate);

  if (daysUntil < 0) {
    return `${Math.abs(daysUntil)} days overdue`;
  }

  if (daysUntil === 0) {
    return "Due today";
  }

  if (daysUntil === 1) {
    return "Due tomorrow";
  }

  return `${daysUntil} days left`;
}

function getUrgencyClass(deadlineDate: string) {
  const daysUntil = getDaysUntil(deadlineDate);

  if (daysUntil < 0) {
    return "border-red-400/30 bg-red-500/10 text-red-100";
  }

  if (daysUntil <= 3) {
    return "border-amber-300/30 bg-amber-400/10 text-amber-100";
  }

  return "border-blue-300/20 bg-blue-500/10 text-blue-100";
}

function formatStatus(status: DeadlineStatus) {
  return status.replaceAll("_", " ");
}

function getStatusClass(status: DeadlineStatus) {
  if (status === "APPLIED") {
    return "border-emerald-400/30 bg-emerald-400/10 text-emerald-100";
  }

  if (status === "INTERVIEW") {
    return "border-blue-300/30 bg-blue-500/10 text-blue-100";
  }

  if (status === "REJECTED") {
    return "border-red-400/30 bg-red-500/10 text-red-100";
  }

  return "border-white/10 bg-white/[0.04] text-slate-300";
}

function DeadlineStat({
  label,
  value,
  description,
  tone = "neutral",
}: {
  label: string;
  value: number;
  description: string;
  tone?: "neutral" | "success" | "warning";
}) {
  const toneClass =
    tone === "success"
      ? "border-emerald-400/20 bg-emerald-400/10"
      : tone === "warning"
        ? "border-amber-300/20 bg-amber-400/10"
        : "border-white/10 bg-white/[0.04]";

  return (
    <article className={`rounded-lg border p-5 ${toneClass}`}>
      <p className="text-sm text-slate-400">{label}</p>
      <p className="mt-3 text-3xl font-semibold text-white">{value}</p>
      <p className="mt-2 text-sm text-slate-500">{description}</p>
    </article>
  );
}

function Field({
  label,
  name,
  placeholder,
  type = "text",
  required = false,
  defaultValue,
}: {
  label: string;
  name: string;
  placeholder?: string;
  type?: string;
  required?: boolean;
  defaultValue?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-300">{label}</span>
      <input
        name={name}
        type={type}
        required={required}
        defaultValue={defaultValue}
        className="mt-2 w-full rounded-md border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-blue-400"
        placeholder={placeholder}
      />
    </label>
  );
}

function EditDeadlineForm({
  deadline,
  onCancel,
  onSubmit,
}: {
  deadline: DeadlineItem;
  onCancel: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>, id: string) => void;
}) {
  return (
    <form className="rounded-lg border border-blue-300/20 bg-blue-500/10 p-4" onSubmit={(event) => onSubmit(event, deadline.id)}>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Company name" name="companyName" defaultValue={deadline.companyName} required />
        <Field label="Internship title" name="jobTitle" defaultValue={deadline.jobTitle} required />
        <Field label="Application URL" name="applicationUrl" defaultValue={deadline.applicationUrl ?? ""} />
        <Field
          label="Deadline date"
          name="deadlineDate"
          type="date"
          defaultValue={deadline.deadlineDate.slice(0, 10)}
          required
        />
      </div>
      <label className="mt-4 block">
        <span className="text-sm font-medium text-slate-300">Notes</span>
        <textarea
          name="notes"
          rows={3}
          defaultValue={deadline.notes ?? ""}
          className="mt-2 w-full resize-none rounded-md border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-blue-400"
        />
      </label>
      <div className="mt-4 flex gap-3">
        <button className="rounded-md bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-400">
          Save
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-white/10 px-4 py-2 text-sm text-slate-200 hover:border-blue-300"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
