I only used AI for suggestions on what might warrant refactoring.

Prompt: "what recommendations for refactors do you have?"

Response: 
Highest-priority refactors
Centralize HTTP error handling

- ApplicationController.ts and ResumeController.ts duplicate error mapping and try/catch blocks.
- Add a typed application error base class plus one Express error middleware.
- Replace controller-local console.error calls with structured logging and consistent fallback responses.

Replace manual request parsing with Zod schemas

- Zod is already a dependency, but JobController.ts uses manual parsing and unsafe casts.
- In particular, companyId is cast to number without validating that it is a positive integer.
- Create reusable schemas for IDs, job bodies, query parameters, and application bodies.

Correct inconsistent status-code handling

- JobController.ts converts many service and database failures into 403.
- Return 404 for missing resources, 409 for conflicts, 422/400 for invalid input, and 500 for unexpected infrastructure failures.

Improve dependency composition

- container.ts is a large imperative composition root.
- Keep it, but split wiring by feature—auth, resumes, applications, jobs, and notifications—or introduce small factories where useful.

Type authenticated requests

- Several controllers repeatedly use res.locals.user as PublicUser.
- Add an Express Locals declaration or an authenticated Request helper, removing cast-based access.

Centralize environment configuration

- Environment variables are read throughout the server: prisma.ts, server.ts, and container.ts.
- Parse configuration once with Zod, so missing or invalid variables fail during startup with clear errors.
- Also avoid hard-coded CORS origins in app.ts.

Improve server lifecycle management

- server.ts should register graceful shutdown for the HTTP/HTTPS servers and Prisma client.
- Add readiness/startup handling and a health endpoint.

Standardize package scripts

- package.json should add:
- - typecheck
- - test:coverage
- - format / format:check
- - explicit test runs for unit, integration, API, and acceptance suites
- Consider running tests and lint in CI as separate, required jobs.
The most valuable first change would be a shared Zod validation layer plus global error middleware. Those two refactors would remove substantial duplicated code and make status handling substantially more consistent.