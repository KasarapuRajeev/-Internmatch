import { NextResponse } from "next/server";
import { getCurrentUser } from "../../../../lib/auth";
import { scrapeJobUrl, searchJobDescription } from "../../../../lib/jobs/firecrawl";

type FetchJobBody = {
  companyName?: string;
  jobTitle?: string;
  jobUrl?: string;
};

function isValidUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }

  const body = (await request.json()) as FetchJobBody;
  const companyName = body.companyName?.trim() ?? "";
  const jobTitle = body.jobTitle?.trim() ?? "";
  const jobUrl = body.jobUrl?.trim() ?? "";

  try {
    const result =
      jobUrl.length > 0
        ? isValidUrl(jobUrl)
          ? await scrapeJobUrl(jobUrl)
          : null
        : companyName && jobTitle
          ? await searchJobDescription({ companyName, jobTitle })
          : null;

    if (!result) {
      return NextResponse.json(
        { error: "Enter a valid job URL, or enter both company and internship title." },
        { status: 400 },
      );
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Job description fetch failed.", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not fetch the job description. Paste it manually instead.",
      },
      { status: 502 },
    );
  }
}
