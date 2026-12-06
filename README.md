# GlobalRecruit-Hub

GlobalRecruit Hub helps international athletes put together the information a college coach needs. An athlete can save one recruiting profile, find coaches through official college athletics pages, and download a PDF to introduce themselves.

[Open GlobalRecruit Hub](https://globalrecruit-hub.onrender.com/) | [View the Jira board](https://gabrielsaldanha.atlassian.net/jira/software/projects/GH/boards/4/backlog)

## Architecture

Render runs one Express application. It serves the pages in `public/` and handles the API requests those pages make. For example, when an athlete saves a profile, the profile route takes the athlete ID from the session. The profile model uses that ID in a parameterized SQL query against Neon PostgreSQL. Saving the profile again updates the same row.

The PDF route reads that same profile and passes it to the recruiting PDF service for formatting. The coach directory reads from `src/data/coaches.js`, where each entry has an official source and a review date. Updating a directory entry requires a new deployment. The outreach tracker stores athlete-owned records in PostgreSQL and maps the saved coach ID back to that reviewed directory entry when it displays the history.

## Local setup

Use Node.js 22 or later. Run `npm ci`, copy `.env.example` to `.env`, and set your own database URL and a random session secret of at least 32 characters. Never commit `.env`.

Run `npm run db:migrate` only against the intended development database, then `npm run dev`. The migration creates the athlete table. PostgreSQL sessions are created automatically by the session store. Use an isolated Neon development branch for schema work.

For production, set `NODE_ENV=production` and `APP_ORIGIN` to the exact HTTPS site origin without a trailing slash. The app expects one trusted reverse proxy, as on Render. Development defaults to direct HTTP with no trusted proxy.

## Authentication

Register at `/register.html`, sign in at `/login.html`, and view your account at `/dashboard.html`. API routes are `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, and `POST /api/auth/logout`.

Passwords require at least 8 characters and at most 72 UTF-8 bytes and are hashed with bcrypt using cost 12. Registration and login rotate the session ID. Session cookies are HttpOnly, SameSite=Lax, and Secure in production. Sessions expire after 24 hours. API responses disable caching. Mutations reject cross-origin browser requests.

Login and registration share a limit of 20 requests per IP per 15 minutes. The limiter is bounded and stored per process, so it resets on restart. Use a shared rate-limit store before scaling to multiple application instances.

## Tests

Run the complete test suite with:

```bash
npm test -- --coverage
```

Tests use mocked database operations and in-memory sessions, with no Neon credentials or database changes. HTTP integration tests exercise the real Express middleware stack. Controller, model, and security middleware tests run without opening sockets.

GitHub Actions runs the suite on pull requests targeting `main` and on pushes to `main` and `feature/athlete-auth`. After deployment, check `/api/health`, then sign in with a test account, save a profile, sign out, and sign back in to confirm the profile persists. The health endpoint confirms Express responds. Saving and reopening the profile also checks the database and session store.

## Athlete profile

After signing in, open `/profile.html` from the dashboard. `GET /api/profile` retrieves the current athlete's saved details and `PUT /api/profile` creates or updates them. Both routes require a session and derive ownership from it. Run the migrations on an isolated Neon branch before testing profile persistence. The second migration creates the athlete-owned profile table. The migration script applies numbered SQL files in order.

## Coach directory

Open `/coaches.html` from the dashboard. The directory contains five manually checked men's soccer contacts from official athletics pages, each with a source link and review date. Search by coach or school and narrow the list by sport, state, or division. Contact information is a snapshot. Recheck the official source before outreach. A directory listing never guarantees admission, immigration eligibility, roster placement, financial aid, or a scholarship. Edit `src/data/coaches.js` only after checking the official page and updating the review date.

## Responsible use and final checks

Athlete profiles, saved coaches, and outreach records are scoped to the authenticated athlete. Enter only recruiting information you are comfortable sharing with a coach. The site does not send email, promise a recruiting outcome, or make immigration, admission, roster, or financial-aid decisions.

Before a final submission or deployment, complete this manual smoke test:

1. In a private browser session, confirm that `/dashboard.html`, `/profile.html`, `/saved-coaches.html`, `/outreach.html`, `/outreach-tracker.html`, and their API routes redirect or return 401 before sign-in.
2. Sign in as Athlete A and create a profile, saved coach, and outreach record. Sign in as Athlete B and confirm none of Athlete A's profile, saved coaches, or outreach records appear.
3. On the coach directory, confirm every card shows an official-source link and a checked date. Open the source before using a contact.
4. Use only the keyboard: Tab from the visible **Skip to main content** link through navigation, filters/forms, and buttons. Confirm each focused control has a visible outline and Enter/Space activates the expected control.
5. Generate an outreach draft and confirm the app says it does not send email automatically and requires the PDF to be attached manually.

## Saved coaches

Use **Save coach** in the directory to keep a private shortlist, or open `/saved-coaches.html` from the dashboard to view and remove saved contacts. `POST /api/saved-coaches` and `DELETE /api/saved-coaches/:coachId` require a signed-in athlete and use the session athlete ID, so one athlete cannot view or change another athlete's shortlist. The database enforces one saved relationship per athlete and coach; saving the same coach again is safe and does not create a duplicate.

## Outreach drafts

From a saved coach, choose **Draft outreach** to open an editable email draft. The server builds it only from the athlete's saved profile and the selected coach's reviewed directory information. `POST /api/outreach/draft` rejects unsaved contacts and incomplete profiles. The app never sends email: the athlete reviews the text, copies it or opens their own email app where supported, and attaches the recruiting PDF manually.

## Outreach tracker

Open `/outreach-tracker.html` from a saved coach or the saved-coaches navigation to privately log a planned, sent, or replied contact. An entry must use one of that athlete's saved coaches, a real calendar date, and one of the supported channels: email, phone, or other. `GET`, `POST`, and `PATCH /api/outreach-log` all scope records to the signed-in athlete, so an athlete cannot read or update another athlete's history.

## Recruiting PDF

The dashboard downloads a PDF from `GET /api/recruiting-pdf`. Choose **Classic profile** for a traditional, detail-forward page or **Coach-ready summary** for grouped athlete, academic, achievement, and highlight sections. The endpoint requires a session, reads the athlete's saved profile, and returns a helpful 422 error for incomplete required information. A valid optional highlight URL and optional athlete-confirmed achievements appear only when supplied. The layout parameter is limited to `classic` or `coach-ready`; other values are rejected. Deploy with dependencies installed from the committed lockfile.

## Troubleshooting

| What you see | What to check |
|---|---|
| Startup stops with a session secret error | Set `SESSION_SECRET` to a random value of at least 32 characters in the environment where the app runs, then restart it. |
| The API responds but the profile table is missing | Confirm the app and migration use the same development database. Run `npm run db:migrate` against that database and retry the save. |
| A form returns 403 with “Cross-origin requests are not allowed” | Open the form from the app itself. Check that `APP_ORIGIN` matches the address in the browser, including the scheme and any port, without a trailing slash. |
| The PDF download returns 422 | Read the missing fields in the response. The PDF needs a name, sport, position, country, graduation year, and either a GPA or academic context. Save the profile and try the download again. |
