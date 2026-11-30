
## Sprint 3 – AI Usage Log

## Entry 1: Implementation Planning for Job Archiving

**Task ID/Title:** Job Archiving Feature

**Purpose of AI Use:**

Implementation planning and guidance. I used AI to help understand how to implement a job archiving feature without permanently deleting job postings. I wanted to break down the implementation into smaller steps and identify the changes needed in the database, business logic, endpoints, and testing.

**AI Tool Used:** AI assistant.

**Chat Link or Prompt/Response:** See Appendix C for the reconstructed prompt and the AI response.

**AI-Suggested Content:**

- Add an `archived` boolean field to jobs, with a default value of `false`.
- Update the job model to include the archived field.
- Define business rules so that only recruiters can archive or unarchive their own jobs.
- Exclude archived jobs from public listings and prevent job seekers from applying to them.
- Add database queries and endpoints to retrieve archived jobs and update their archived status.
- Test authorization rules and verify that archiving and unarchiving work correctly.

**Validation:**

The suggestions were reviewed to understand how the archiving feature should work across the different parts of the application. The proposed steps helped identify important requirements, such as restricting access to recruiters and making sure archived jobs are hidden from job seekers.

The AI response was used as implementation guidance rather than ready-to-use code.

**Decision:**

Used as guidance. The AI response helped organize the implementation steps and identify the necessary changes to the existing job management functionality. No AI-generated application code was directly copied from this response.

**Reflection:**

The AI helped me understand how to implement job archiving without deleting existing data.

I learned that adding a simple boolean field is not enough by itself, since the archived status also needs to be considered in database queries, authorization checks, and application submissions.

The response was useful for breaking the feature into manageable steps and identifying testing scenarios, especially making sure that only the job owner can archive or unarchive a posting.

**Responsible Person:** Abdulla

## Appendix C – Sprint 3 Prompt and Response

### Prompt 1 – Job Archiving Implementation Structure

**Prompt:**

For a Job Archiving feature, where recruiters should be able to archive and unarchive their job postings without permanently deleting them, can you give me a simple step-by-step structure to help me implement this feature? Explain the database changes, business rules, endpoints, and testing.

**AI Response:**

1. **Add the flag to the data.** Give a job an “archived” true/false field that starts as false, so existing jobs stay active.
2. **Teach the model about it.** Wherever the code describes what a job looks like, include the archived field so it travels with the job everywhere.
3. **Add the business rules.**
   - Only recruiters can archive or view archived jobs.
   - A recruiter can only archive or unarchive their own jobs.
   - If the job doesn’t exist, report “not found”.
   - Job seekers can’t apply to an archived job.
4. **Update the database queries.**
   - Public listings like search and expired jobs skip archived jobs.
   - Add one query to get a recruiter’s archived jobs and one to set the flag.
   - Every place that loads a job also returns the flag.
5. **Expose two endpoints.**
   - One to list the logged-in recruiter’s archived jobs.
   - One to set a job’s archived status to true or false.
   - Both require login and return clear errors: bad input, not logged in, not allowed, not found.
6. **Test it.**
   - Small tests for the rules (own jobs only, recruiters only, missing job).
   - One full-flow test: archive a job, check it’s gone from search and can’t be applied to, then unarchive it and check it’s back.

**The key idea:** archiving doesn’t delete anything. It’s a flag that every part of the app respects, so the recruiter keeps the job and its applications, and job seekers just stop seeing it.
