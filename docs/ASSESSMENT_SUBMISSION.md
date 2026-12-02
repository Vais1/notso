# Assessment Submission and Delivery

## Required deliverables

- Publicly accessible deployed URL.
- Working Vue frontend.
- Working REST API.
- Persistent database.
- README with setup instructions and `Development Process` section.
- Optional Dockerfile/docker-compose only if it can be added without distracting from core functionality.

## README requirements

README should contain:
1. Project overview.
2. Features.
3. Technology stack.
4. Local setup prerequisites.
5. Environment and Cloudflare binding setup.
6. Local D1 setup and migration commands.
7. Development and test commands.
8. Deployment instructions.
9. Live application URL.
10. `Development Process` with 2–3 real AI-use examples.

For each AI example include:
- Actual prompt.
- Actual AI output or concise summary.
- How the result was modified or verified.
- Why the final approach was selected.

Do not fabricate AI prompts or output. Keep a short development log during implementation so this section can be accurate.

## Deployment

Preferred target: Cloudflare Workers.

- Use a local D1 database for development.
- Use a separate staging/production D1 database as appropriate.
- Confirm the target account, Worker name, D1 database and environment before remote changes.
- Apply migrations to the intended remote database only after explicit user approval.
- Deploy only after local checks pass and the user approves deployment.
- Verify the deployed URL, API health, CRUD, autosave and persistence.

Do not claim deployment is complete until the live URL has been opened and tested.

## Submission portal

Use the assessment link in the invitation email. If it was not provided, the assessment document lists:
https://hr.sudu.ai/pretask-submission

Deadline: four days from receipt of the assessment document. Confirm the actual receipt timestamp from the invitation email; do not infer it from the document date.
