export const deadlineStatuses = ["SAVED", "APPLIED", "INTERVIEW", "REJECTED", "OFFER"] as const;

export type DeadlineStatus = (typeof deadlineStatuses)[number];

export type DeadlineItem = {
  id: string;
  companyName: string;
  jobTitle: string;
  applicationUrl: string | null;
  deadlineDate: string;
  status: DeadlineStatus;
  notes: string | null;
};
