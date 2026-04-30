import { NextResponse } from "next/server";
import { getCurrentUser } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { DeadlineStatus, deadlineStatuses } from "../../../../types/deadline";

type DeadlineUpdateBody = {
  companyName?: string;
  jobTitle?: string;
  applicationUrl?: string;
  deadlineDate?: string;
  notes?: string;
  status?: DeadlineStatus;
};

type DeadlineRouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: DeadlineRouteContext) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await request.json()) as DeadlineUpdateBody;
  const data: {
    companyName?: string;
    jobTitle?: string;
    applicationUrl?: string | null;
    deadlineDate?: Date;
    notes?: string | null;
    status?: DeadlineStatus;
  } = {};

  if (body.companyName !== undefined) {
    data.companyName = body.companyName.trim();
  }

  if (body.jobTitle !== undefined) {
    data.jobTitle = body.jobTitle.trim();
  }

  if (body.applicationUrl !== undefined) {
    data.applicationUrl = body.applicationUrl.trim() || null;
  }

  if (body.deadlineDate !== undefined) {
    const deadlineDate = new Date(body.deadlineDate);

    if (Number.isNaN(deadlineDate.getTime())) {
      return NextResponse.json({ error: "Enter a valid deadline date." }, { status: 400 });
    }

    data.deadlineDate = deadlineDate;
  }

  if (body.notes !== undefined) {
    data.notes = body.notes.trim() || null;
  }

  if (body.status !== undefined) {
    if (!deadlineStatuses.includes(body.status)) {
      return NextResponse.json({ error: "Invalid deadline status." }, { status: 400 });
    }

    data.status = body.status;
  }

  const updated = await prisma.deadline.updateMany({
    where: {
      id,
      userId: user.id,
    },
    data,
  });

  if (updated.count === 0) {
    return NextResponse.json({ error: "Deadline not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, context: DeadlineRouteContext) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }

  const { id } = await context.params;
  const deleted = await prisma.deadline.deleteMany({
    where: {
      id,
      userId: user.id,
    },
  });

  if (deleted.count === 0) {
    return NextResponse.json({ error: "Deadline not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
