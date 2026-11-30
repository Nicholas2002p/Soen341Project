# AI feature: Auto apply with AI

## Purpose
A job seeker picks one of their PDF resumes and the AI applies to the open jobs that match it best.
The AI reads the resume, gives every open job a score from 0 to 100 with a short reason, and the
server creates an application for each job with a score of 70 or more (up to 10 per click).
The user sees which jobs were applied to, with the score and the reason, and can review them in History.

## Where it lives
- `POST /api/applications/auto-apply` with `{ resumeId }`
- `ResumeAnalysisService`: resume text → skills, certifications, experience
- `JobMatchingService`: resume profile + open jobs → score and reason per job
- `AutoApplyService`: puts everything together and creates the applications
- `GeminiAiService` and `PdfTextExtractionService` (by Sauron)
- Client: `AutoApply.jsx`, a side panel opened from the ✨ button next to the notification bell

## Inputs
- The text of the selected PDF resume (extracted with pdfjs-dist, limited to 20,000 characters)
- The open jobs the user has not applied to yet (title, category and required skills, up to 50 jobs)

## Model configuration
- Model: Google Gemini `gemini-3.5-flash-lite` (set with `GEMINI_MODEL`, key in `GEMINI_API_KEY`)
- `temperature: 0` so the same input gives answers as stable as possible
- Structured output: `responseMimeType: application/json` with a `responseSchema`, so the answer
  always has the expected fields
- Two calls per click: one to read the resume, one to score all jobs at once (fewer requests on the free tier)

## Prompts
**1. Resume analysis**
```
You read resumes for a job platform.
Extract the following information from the resume below:
- skills: technical and professional skills (for example "React", "SQL", "Customer service").
- certifications: certifications, licenses and diplomas.
- experience: one short line per job or project (for example "Software developer intern at Acme, 2024").
Only use information written in the resume. Do not invent anything.
Return empty lists when nothing matches.

Resume:
"""
<resume text>
"""
```
Schema: `{ skills: string[], certifications: string[], experience: string[] }`

**2. Job matching**
```
You match candidates with job offers on a job platform.
Compare the candidate profile with each job and give every job a score from 0 to 100.
100 means the candidate fits the job perfectly. 0 means there is no fit at all.
Base the score on the skills, certifications and experience of the candidate.
Give one short sentence explaining each score.
Return one entry for every job and keep the same jobId.

Candidate profile:
<profile JSON>

Jobs:
<jobs JSON: jobId, title, category, skills>
```
Schema: `[{ jobId: integer, score: integer, reason: string }]`

## Expected output
```json
{
  "reviewedJobCount": 22,
  "appliedCount": 10,
  "applied": [
    { "applicationId": 7, "jobId": 6, "title": "Full-Stack Developer Intern",
      "companyName": "PixelWorks", "score": 100,
      "reason": "The candidate matches all required skills including JavaScript, React, Node.js, and PostgreSQL." }
  ]
}
```

## Validation strategy
We never use the AI answer as it is:
- The JSON is parsed and checked. Values that are not text are dropped, and an invalid answer gives a clear error.
- Job ids the AI invents (not in the list we sent) and duplicate ids are ignored, so it can never apply to a job that does not exist.
- Scores are rounded and kept between 0 and 100.
- Applications go through the normal `applicationService.apply`, so every usual rule still applies
  (deadline, resume owner, one application per job).

**Unit tests** (fake AI, run in CI): `ResumeAnalysisService.test.ts`, `JobMatchingService.test.ts`, `AutoApplyService.test.ts`
- score threshold (70 applied, 69 not), at most 10 applications
- jobs already applied to are not sent to the AI
- unknown, duplicate and invalid scores from the AI are ignored
- a job that closes while the AI is working is skipped
- recruiters and non PDF resumes are refused before any AI call
- empty resume, no open jobs, invalid JSON

**Manual tests with the real model**
| Input | Result |
|---|---|
| Test resume matching the seed jobs (React, TypeScript, Node.js, PostgreSQL) | 22 jobs reviewed, 10 applications, scores 100 to 70, reasons match the resume |
| Same resume, second click | already applied jobs skipped, only new matches applied |
| Accounting / administration resume (no match) | 22 jobs reviewed, 0 applications, highest score 20 |
| Word resume | 400 "Auto apply only works with PDF resumes." |
| Recruiter account | button hidden, server returns 403 |

The reasons were checked against the resume: they only mention skills that are in the resume.

## Limitations
- Only PDF resumes with real text (a scanned image PDF has no text to read)
- At most 50 open jobs are scored per click
- Job descriptions are not sent, only title, category and skills. Jobs without skills are scored on the title.
- Scores can change a little between two runs (for example 10 then 9 applications with the same resume)
- The free Gemini tier can be busy ("high demand"); the user then has to try again

## Privacy
- The text of the resume is sent to the Google Gemini API to be analysed. The file itself is not sent.
- Our app does not store the AI answer, only the applications that were created.
- On the free tier, Google may use submitted content to improve its products, so a production version
  should use a paid tier or tell users before sending their resume.
- The API key stays in the server `.env` file and is never sent to the client or committed.

## Failure handling
| Case | Response |
|---|---|
| Gemini unreachable, busy, wrong model or no key | 502 "The AI service is not available right now. Please try again later." (details only in the server log) |
| Resume is not a PDF or the text cannot be read | 400 with a clear message |
| Resume does not belong to the user | 404 |
| User is not a job seeker | 403 |
| No open job left | 200 with 0 jobs reviewed, no AI call |
| Job closed or already applied during the run | that job is skipped, the others continue |