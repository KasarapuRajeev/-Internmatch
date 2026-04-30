import { NextResponse } from "next/server";
import { getCurrentUser } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { DeadlineStatus, deadlineStatuses } from "../../../types/deadline";

type DeadlineBody = {
  companyName?: string;
  jobTitle?: string;
  applicationUrl?: string;
  deadlineDate?: string;
  notes?: string;
  status?: DeadlineStatus;
};

function serializeDeadline(deadline: {
  id: string;
  companyName: string;
  jobTitle: string;
  applicationUrl: string | null;
  deadlineDate: Date;
  status: string;
  notes: string | null;
}) {
  return {
    ...deadline,
    status: deadlineStatuses.includes(deadline.status as DeadlineStatus)
      ? deadline.status
      : "SAVED",
    deadlineDate: deadline.deadlineDate.toISOString(),
  };
}

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }

  const deadlines = await prisma.deadline.findMany({
    where: { userId: user.id },
    orderBy: { deadlineDate: "asc" },
  });

  return NextResponse.json({ deadlines: deadlines.map(serializeDeadline) });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }

  const body = (await request.json()) as DeadlineBody;
  const companyName = body.companyName?.trim() ?? "";
  const jobTitle = body.jobTitle?.trim() ?? "";
  const applicationUrl = body.applicationUrl?.trim() || null;
  const deadlineDate = body.deadlineDate ? new Date(body.deadlineDate) : null;
  const notes = body.notes?.trim() || null;

  if (!companyName || !jobTitle || !deadlineDate || Number.isNaN(deadlineDate.getTime())) {
    return NextResponse.json(
      { error: "Company, role, and deadline date are required." },
      { status: 400 },
    );
  }

  const deadline = await prisma.deadline.create({
    data: {
      userId: user.id,
      companyName,
      jobTitle,
      applicationUrl,
      deadlineDate,
      notes,
      status: body.status && deadlineStatuses.includes(body.status) ? body.status : "SAVED",
    },
  });

  return NextResponse.json({ deadline: serializeDeadline(deadline) });
}
