# InternMatch

InternMatch helps students understand their internship fit before they apply. A student uploads or pastes a resume, provides an internship role, and receives a recruiter-style readiness report with a match score, strong skills, partial skills, missing skills, resume advice, project suggestions, and application tracking.

## MVP Features

- Landing page
- Student signup, login, and logout
- Resume analyzer workflow
- Resume PDF/image upload
- Local PDF text extraction
- Job description fetching from a job URL
- AI scoring with provider fallback
- Strong / partial / missing skill grading
- Recruiter-style result report
- Dashboard with saved analyses and upcoming deadlines
- Deadline tracker with status and urgency labels

## Tech Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- PostgreSQL
- Prisma
- OpenAI API
- Gemini API
- Firecrawl API
- `unpdf` for local PDF text extraction

## Local Setup

1. Install dependencies:

```powershell
npm.cmd install
```

2. Copy `.env.example` to `.env` and fill in your local values:

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/internmatch?schema=public"
SESSION_SECRET="replace-with-a-long-random-secret"
OPENAI_API_KEY=""
OPENAI_ANALYZER_MODEL="gpt-5.5"
GEMINI_API_KEY=""
GEMINI_ANALYZER_MODEL="gemini-3-flash-preview"
FIRECRAWL_API_KEY=""
OCR_SPACE_API_KEY=""
```

3. Run the database migration:

```powershell
npx.cmd prisma migrate dev
```

4. Start the app:

```powershell
npm.cmd run dev
```

5. Open:

```text
http://localhost:3000
```

## Useful Commands

```powershell
npm.cmd run dev
npm.cmd run lint
npm.cmd run build
npx.cmd prisma migrate dev
```

## Analyzer Flow

The analyzer uses this order:

1. OpenAI first
2. Gemini backup if OpenAI fails
3. Keyword fallback if both AI providers fail

The result page shows which analyzer was used and displays provider failure messages when a fallback happens.

## Resume Extraction Flow

Resume uploads use this order:

1. Local PDF text extraction for normal text PDFs
2. OCR.space when configured for image/scanned resumes
3. Gemini OCR fallback
4. Manual paste remains available

This reduces AI quota usage for normal PDF resumes.

## Skill Grading

InternMatch separates skills into:

- Strong matches: fully proven by the resume
- Partial matches: mentioned only as beginner/basic or weakly evidenced
- Missing skills: required by the role but not shown clearly

This avoids treating `Beginner React` as equal to production React experience.

## Database Models

- `User`
- `Resume`
- `Analysis`
- `Deadline`

## Current Limitations

- AI provider quotas can fail, so fallback behavior is required.
- Job scraping depends on the target site being readable by Firecrawl.
- OCR.space is optional and should be added for stronger scanned-resume support.
- This is an MVP, not a production-hardened hiring system.

## Suggested Manual Test

1. Sign up or log in
2. Open `/analyzer`
3. Upload or paste a resume
4. Fetch a job description from a job URL
5. Run analysis
6. Confirm the result page shows score, verdict, and skill grading
7. Open `/dashboard`
8. Add a deadline in `/deadlines`
9. Confirm saved data appears correctly

## Future Ideas

- Dedicated resume/job parser integration such as Affinda or RChilli
- OCR.space setup for scanned resumes
- Hidden internship finder
- Warm introduction engine
- Mock interview coach
- University partnership dashboard
