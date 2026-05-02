type FirecrawlSearchResult = {
  title?: string;
  description?: string;
  url?: string;
  markdown?: string;
};

type FirecrawlSearchResponse = {
  success?: boolean;
  data?: FirecrawlSearchResult[] | { web?: FirecrawlSearchResult[] };
};

type FirecrawlScrapeResponse = {
  success?: boolean;
  data?: {
    title?: string;
    url?: string;
    markdown?: string;
  };
};

function getFirecrawlKey() {
  return process.env.FIRECRAWL_API_KEY;
}

function normalizeMarkdown(value: string) {
  return value
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim()
    .slice(0, 12000);
}

function extractSearchResults(response: FirecrawlSearchResponse) {
  if (Array.isArray(response.data)) {
    return response.data;
  }

  return response.data?.web ?? [];
}

function pickBestResult(results: FirecrawlSearchResult[]) {
  const careerWords = ["intern", "internship", "job", "career", "university", "student"];

  return (
    results.find((result) => {
      const text = `${result.title ?? ""} ${result.description ?? ""} ${result.url ?? ""}`.toLowerCase();
      return result.url && result.markdown && careerWords.some((word) => text.includes(word));
    }) ??
    results.find((result) => result.url && result.markdown) ??
    results.find((result) => result.url)
  );
}

async function firecrawlFetch(path: string, body: object) {
  const apiKey = getFirecrawlKey();

  if (!apiKey) {
    throw new Error("FIRECRAWL_API_KEY is not configured.");
  }

  const response = await fetch(`https://api.firecrawl.dev/v2/${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Firecrawl request failed with status ${response.status}.`);
  }

  return response.json();
}

export async function scrapeJobUrl(url: string) {
  const response = (await firecrawlFetch("scrape", {
    url,
    formats: ["markdown"],
    onlyMainContent: true,
  })) as FirecrawlScrapeResponse;

  const markdown = response.data?.markdown;

  if (!markdown) {
    throw new Error("No job description content found at this URL.");
  }

  return {
    jobDescription: normalizeMarkdown(markdown),
    sourceUrl: response.data?.url ?? url,
  };
}

export async function searchJobDescription({
  companyName,
  jobTitle,
}: {
  companyName: string;
  jobTitle: string;
}) {
  const query = `${companyName} ${jobTitle} internship job description careers`;
  const response = (await firecrawlFetch("search", {
    query,
    limit: 5,
    sources: ["web"],
    scrapeOptions: {
      formats: ["markdown"],
      onlyMainContent: true,
      parsers: [],
      timeout: 20000,
    },
  })) as FirecrawlSearchResponse;

  const bestResult = pickBestResult(extractSearchResults(response));

  if (!bestResult?.url || !bestResult.markdown) {
    throw new Error("Could not find a readable job description source.");
  }

  return {
    jobDescription: normalizeMarkdown(bestResult.markdown),
    sourceUrl: bestResult.url,
  };
}
