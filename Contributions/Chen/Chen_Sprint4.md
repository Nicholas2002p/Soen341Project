# Contribution Log

## Overview

This document summarizes the Sprint 4 development contributions completed by **Chen**, primarily focused on implementing, testing, and improving the AI Resume Feedback feature.

The work contributed directly to CareerConnect's job-seeker functionality by allowing authenticated users to receive AI-generated recommendations on their resumes, including missing keywords, spelling, formatting, and areas for improvement. The feature also supports persistent feedback storage and regeneration.

**Total Time Spent: 9 hours**

## Contributions

### 1. Implemented AI Resume Feedback Backend

- **Time Spent:** 3 hours
- **User Story:** [#169 – US-17 AI Resume Feedback](https://github.com/Nicholas2002p/Soen341Project/issues/169)
- **Pull Request:** [#183 – AI Resume Feedback](https://github.com/Nicholas2002p/Soen341Project/pull/183)
- **Description:**
  - Implemented the backend AI Resume Feedback functionality using the project's layered architecture.
  - Added the `IResumeFeedbackService` interface.
  - Implemented `ResumeFeedbackService` to manage AI resume feedback business logic.
  - Integrated the existing PDF text extraction service and Google Gemini API to analyze uploaded PDF resumes.
  - Developed an AI prompt to provide recommendations regarding keywords, spelling, formatting, organization, and resume strength.
  - Updated `ResumeController` and `ResumeRoutes` to support AI resume feedback.
  - Integrated the resume feedback service into the application's dependency container.
  - Added authenticated endpoints for:
    - Retrieving previously generated feedback through `GET /api/resumes/:id/feedback`.
    - Generating and regenerating feedback through `POST /api/resumes/:id/feedback`.
  - Added validation to ensure users can only generate and retrieve feedback for resumes they own.
  - Added error handling for unsupported file formats, unreadable PDFs, and AI service failures.

### 2. Implemented AI Feedback Persistence and Regeneration

- **Time Spent:** 1 hour
- **Pull Request:** [#183 – AI Resume Feedback](https://github.com/Nicholas2002p/Soen341Project/pull/183)
- **Description:**
  - Updated the Prisma `Resume` model to include `aiFeedback` and `aiFeedbackGeneratedAt` fields.
  - Created a database migration to support persistent AI feedback storage.
  - Added the `ResumeFeedback` domain interface.
  - Updated `IResumeRepository` and `PrismaResumeRepository` to support retrieving and saving AI feedback.
  - Implemented feedback retrieval without requiring additional Gemini API requests.
  - Implemented feedback regeneration to allow users to request updated recommendations.
  - Ensured previously generated feedback is preserved when regeneration fails.
  - Reduced unnecessary Gemini API requests by storing feedback in the database.

### 3. Implemented AI Resume Feedback Frontend

- **Time Spent:** 2 hours
- **Pull Request:** [#183 – AI Resume Feedback](https://github.com/Nicholas2002p/Soen341Project/pull/183)
- **Description:**
  - Implemented the `ResumeFeedback.jsx` component and its corresponding SCSS stylesheet.
  - Integrated the AI feedback component into `ResumeUpload.jsx`.
  - Added frontend API functions for retrieving and generating AI resume feedback.
  - Added buttons for generating and regenerating feedback.
  - Displayed previously saved feedback and its generation timestamp.
  - Implemented loading states and error messages for AI feedback requests.
  - Added asynchronous request handling using `AbortController` to prevent obsolete requests from updating component state.
  - Added a privacy notice informing users that extracted resume text is sent to Google Gemini.
  - Added a disclaimer regarding potential inaccuracies in AI-generated recommendations.

### 4. Implemented API and Integration Tests

- **Time Spent:** 3 hours
- **Pull Request:** [#183 – AI Resume Feedback](https://github.com/Nicholas2002p/Soen341Project/pull/183)
- **Description:**
  - Created `ResumeFeedbackApi.test.ts` to validate the AI resume feedback endpoints.
  - Added API tests covering:
    - Authentication and authorization.
    - Feedback generation and retrieval.
    - Feedback persistence and regeneration.
    - Invalid resume IDs and unsupported file formats.
    - AI service failures and empty responses.
    - Preservation of previously saved feedback when regeneration fails.
  - Created `ResumeFeedbackLifecycle.test.ts` to validate the complete AI resume feedback lifecycle.
  - Generated a valid PDF test fixture programmatically to test the actual PDF text extraction service.
  - Tested the integration between the HTTP API, backend services, PDF text extraction, file storage, and database.
  - Mocked Gemini API responses to ensure automated tests do not depend on external AI service availability.

## Repository Activity

[Issues assigned to Chen](https://github.com/Nicholas2002p/Soen341Project/issues?q=is%3Aissue+assignee%3Apmflf)

[Pull Requests by Chen](https://github.com/Nicholas2002p/Soen341Project/pulls?q=is%3Apr+author%3Apmflf)

[Commits by Chen on Sprint 4](https://github.com/Nicholas2002p/Soen341Project/commits/sprint-4/?author=pmflf)

### Major Sprint 4 Pull Requests

- [#183 – AI Resume Feedback](https://github.com/Nicholas2002p/Soen341Project/pull/183)

## Summary

| Contribution | Time Spent |
|---|---:|
| AI Resume Feedback backend implementation | 3 hours |
| AI feedback persistence and regeneration | 1 hour |
| AI Resume Feedback frontend implementation | 2 hours |
| API and integration testing | 3 hours |
| **Total** | **9 hours** |
