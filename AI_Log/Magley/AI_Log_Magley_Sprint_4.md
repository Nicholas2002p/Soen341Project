Template:
    Task ID/Title: A short description of the task.
    Purpose of AI Use: Why AI was used ( brainstorming, requirements analysis, coding, debugging,
    testing, documentation, review).
    Chat Link or Prompt/Response: Link to the conversation or the full prompt and AI response.
    AI-Suggested Content: Summary of what the AI proposed or generated.
    Validation: How the output was verified (e.g., manual review, testing, peer review, static analysis,
    CI/CD checks, comparison with requirements).
    Decision: Indicate whether the AI output was:
    - Accepted
    - Modified before use
    - Rejected
    Reflection: Briefly describe what was learned from the interaction and whether the AI assistance was
    useful.
    Responsible Person: Team member who conducted the interaction and completed the task

Log 1:
    Task ID/Title: Debugging the real Gemini calls
    Purpose of AI Use: Debugging
    Chat Link or Prompt/Response: Prompt: the route returns 502 "The AI service is not available". Response:
    read the server log; gemini-2.5-flash is no longer available for new keys, then the model was overloaded
    ("high demand"), so try again or use a lighter model.
    AI-Suggested Content: reading the server error, checking the list of models available for the key
    Validation: the route worked with gemini-3.5-flash-lite 
    Decision: Modified before use
    Reflection: The server log was the key to find the real cause; the clean 502 message kept the error
    details away from the user.
    Responsible Person: Magley Pierre

Log 2:
    Task ID/Title: Merge conflicts with sprint-4 and review changes (PR#160, PR#166)
    Purpose of AI Use: Code review and debugging
    Chat Link or Prompt/Response: Prompt: resolve the conflicts after merging sprint-4 (container.ts, Api.jsx,
    google.jsx, Registration.jsx). Response: keep both sides, adapt my code to React Router (navigate instead
    of setView) and put the Google button under Register as asked in the review.
    AI-Suggested Content: which side of each conflict to keep and the small changes needed
    Validation: no conflict markers left, all server tests pass, manual test in the browser, CI green
    Decision: Accepted
    Reflection: Merging often and testing right after avoided bigger problems before the demo.
    Responsible Person: Magley Pierre
