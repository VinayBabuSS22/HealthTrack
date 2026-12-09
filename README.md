# HealthTrack

HealthTrack is a patient-facing symptom journal for recording symptoms and severity, reviewing history, viewing daily average severity, and downloading a PDF summary. It addresses the need for a simple way to track patient-reported symptoms over time. It does not diagnose conditions or recommend treatment.

## Features

- Account registration, sign-in, and sign-out.
- A private patient profile for each registered account.
- Symptom submissions with severity scores and server-generated timestamps.
- Patient-specific history and 30-day analytics grouped by Asia/Kolkata calendar date.
- PDF reports with a daily-average chart and symptom details.
- Responsive dashboard with loading, empty, retry, and error states.

## Application workflow

1. A patient registers or signs in and receives an individual patient profile.
2. The patient records one or more symptoms and severity scores.
3. The dashboard displays recent activity and daily average severity.
4. The patient reviews full history or downloads a PDF report.

## Screenshots

No application screenshots are included yet: the available shared dashboard session could not be verified as containing only synthetic records. See [docs/screenshots/README.md](docs/screenshots/README.md) for a checklist. Add only genuine screenshots captured with synthetic accounts; do not include real patient records, credentials, cookies, or tokens.

## Technology

- **Frontend:** React 19, Vite 8, Axios, Recharts, Lucide React, CSS.
- **Backend:** Node.js, Express 5, Mongoose 9.
- **Database:** MongoDB Atlas.
- **Authentication:** bcrypt, MongoDB-backed HTTP-only sessions, CSRF tokens, and authentication rate limiting.
- **Reporting and dates:** PDFKit and `date-fns-tz`.
- **Quality checks:** Node.js built-in test runner, ESLint, and Vite production build.

## Architecture and security

```mermaid
flowchart LR
  Browser[React + Vite browser app]
  API[Express REST API]
  Mongo[(MongoDB Atlas)]
  PDF[PDFKit report service]

  Browser -->|Axios, credentials, CSRF header| API
  API -->|Mongoose queries and transactions| Mongo
  API --> PDF
  PDF -->|PDF response| Browser
```

In production the frontend and API are deployed separately. The browser sends
requests to `VITE_API_URL`; the API allows only the configured `CLIENT_URL`
and enables credentialed CORS.

The Vite entry point renders the React application, router, and authentication
context. Pages use the API modules in `client/src/services/`. The shared Axios
instance includes credentials and handles expired authentication. Symptom
forms obtain a CSRF token before state-changing requests. Dashboard history and
analytics are fetched for the authenticated patient; the history page applies
its date filter and sorts records oldest first.

`server/server.js` loads configuration, applies Helmet, CORS, request logging,
and JSON body limits, connects to MongoDB, and configures sessions and API
routes. Routes delegate to controllers and middleware for authentication,
CSRF, ownership checks, validation, and error responses. PDF layout and
rendering are handled by `server/services/reportService.js`.

Passwords are hashed with bcrypt. Sign-in regenerates the session; sessions
are stored in MongoDB. The HTTP-only `healthtrack.sid` cookie uses
`SameSite=Lax` in development and `SameSite=None; Secure` in production.
State-changing requests require a session-bound token in `X-CSRF-Token`, and
the server rejects requests whose `Origin` differs from `CLIENT_URL`.
Production startup requires a 32-character session secret and an exact public
HTTPS `CLIENT_URL`.

Registration creates the user and a separate patient profile in a MongoDB
transaction. For authenticated requests, middleware resolves the user and
patient profile from the session. Read routes that contain a patient ID
require it to match the session-owned patient; symptom creation derives the
patient ID on the server and does not accept a client-supplied ID. Password
hashes are excluded from ordinary reads and API responses.

`POST /api/symptoms` accepts one or more symptom entries. Validation rejects
unknown fields, blank descriptions, descriptions over 120 characters, and
severity values that are not integers from 1 through 10. The controller adds
the authenticated patient's ID and Mongoose supplies the timestamp. History
queries filter by patient and sort ascending by timestamp, then ID.

Analytics filters records to the requested calendar range, unwinds symptom
entries, and groups individual severity values by Asia/Kolkata date. It returns
each date's average and count in date order. The range includes today and the
preceding `days - 1` local calendar dates, excludes future timestamps, and
defaults to 30 days.

The PDF report applies the same patient ownership and calendar-range checks,
queries records newest first, excludes legacy `medicines` data, and passes the
records and patient profile to PDFKit. It includes patient details, symptom
descriptions and severity, a daily-average chart, page numbers, and a
non-diagnosis disclaimer. The result is streamed as an attachment with
`Cache-Control: no-store`.

The default Render and Vercel domains are cross-site, so some browsers or
privacy settings may block production session cookies. Custom frontend and API
hostnames under the same registrable domain are preferable for more reliable
sessions.

## Repository layout

```text
HealthTrack/
├── client/                 # React/Vite app, pages, components, API services
│   ├── .env.example
│   └── vercel.json
├── server/                 # Express API, models, middleware, tests
│   └── .env.example
├── docs/
│   └── screenshots/
├── render.yaml
└── README.md
```

`client/` and `server/` are separate npm projects with independent manifests and lockfiles.

## Data model

- **User:** normalized unique email, name, bcrypt password hash, and timestamps.
- **Patient:** unique patient ID, name, and optional unique owner user ID. Registered accounts each receive a separate profile.
- **DailyHealthLog:** patient ID, server-generated timestamp, one or more symptom entries (`description`, integer `severity` from 1–10), creation time, and optional internal source. A compound patient/timestamp index supports history queries.

Descriptions are trimmed and limited to 120 characters. Registration uses a MongoDB transaction, so the database must support transactions (MongoDB Atlas replica sets do). New functionality is symptom-only; legacy `medicines` data is not migrated and is excluded from new schema writes, history responses, and reports.

## API

### Base URL and request conventions

Local development uses `http://localhost:5000/api`; the production API origin
is assigned by the hosting platform. Success responses use
`{"success":true,"data":...}` and JSON errors use
`{"success":false,"error":{"message":"..."}}`.

Browser requests must include credentials. Requests that change state also
require the session-bound token in `X-CSRF-Token`. The server permits only its
configured `CLIENT_URL`. Authentication endpoints are limited to 10 attempts
per 15-minute window. Protected routes return `401` when the request has no
valid authenticated session unless otherwise noted.

### Health check

`GET /health` is the public Render readiness endpoint outside the `/api`
prefix. It returns `200 {"status":"ok"}` when MongoDB is connected, or
`503 {"status":"unavailable"}` otherwise. It does not expose database details.

### Authentication

- **`GET /api/auth/csrf`** — No authentication required. Initializes a session
  if needed and returns `data.csrfToken`. This token is not a bearer
  credential; the session cookie must also accompany the request.
- **`POST /api/auth/register`** — Requires `X-CSRF-Token`. Accepts `name`,
  `email`, `password`, and `confirmPassword`. Passwords must be 8–128
  characters and contain uppercase, lowercase, numeric, and symbol
  characters. Names are 2–80 characters; unknown fields are rejected.
  Returns `201` with the public user, patient profile, new CSRF token, and
  session cookie. Errors: `400` invalid input, `403` invalid/missing CSRF,
  `409` email already registered, `429` rate limit.
- **`POST /api/auth/login`** — Requires `X-CSRF-Token`; accepts `email` and
  `password`. Returns `200` with public user, patient profile, rotated CSRF
  token, and regenerated session. Errors: `400` malformed input, `401`
  invalid credentials, `403` invalid/missing CSRF, `429` rate limit.
  Credential failures use a generic message.
- **`GET /api/auth/me`** — Requires authentication. Returns `200` with
  `data.user` (`userId`, `name`, `email`) and `data.patient`
  (`patientId`, `name`).
- **`POST /api/auth/logout`** — Requires authentication and `X-CSRF-Token`.
  Returns `204` after invalidating the session and clearing the cookie.
  Errors: `401` unauthenticated, `403` invalid/missing CSRF.

Example registration request:

```json
{
  "name": "Aarav Sharma",
  "email": "aarav@example.test",
  "password": "StrongPass123!",
  "confirmPassword": "StrongPass123!"
}
```

Example login request:

```json
{ "email": "aarav@example.test", "password": "StrongPass123!" }
```

### Patient profile

`GET /api/patients/current` requires authentication and returns the
session-owned patient profile in `data`.

### Symptoms

- **`POST /api/symptoms`** — Requires authentication and `X-CSRF-Token`.
  Accepts a `symptoms` array of one or more
  `{ "description": "...", "severity": 1 }` entries. Descriptions must be
  nonempty and at most 120 characters; severity must be an integer from 1
  through 10. Unexpected fields are rejected. Patient ID and timestamp are
  server-controlled and must not be sent. Returns `201` with the saved health
  log, authenticated patient ID, and server-generated timestamp. Errors:
  `400` invalid input, `401` unauthenticated, `403` invalid/missing CSRF.
- **`GET /api/patients/:patientId/symptoms`** — Requires authentication and
  the path ID must match the session-owned patient. Returns `200` with the
  patient's health logs, sorted oldest first; empty history is `[]`. Errors:
  `401` unauthenticated, `404` patient ID is not owned by the session.

Example symptom submission:

```json
{
  "symptoms": [
    { "description": "Headache", "severity": 8 },
    { "description": "Fever", "severity": 6 }
  ]
}
```

### Analytics

`GET /api/patients/:patientId/analytics?days=30` requires authentication and
patient ownership. `days` defaults to 30 and must be an integer from 1 to 365.
The `200` response is an array ordered by local date, with items shaped like
`{ "date": "2026-12-01", "averageSeverity": 6.5, "symptomCount": 2 }`.
Dates without records are omitted; averages include each symptom entry on the
date. The date range uses Asia/Kolkata calendar days and excludes future
timestamps. Example response:

```json
{
  "success": true,
  "data": [
    { "date": "2026-12-01", "averageSeverity": 6.5, "symptomCount": 2 }
  ]
}
```

Errors: `400` invalid `days`, `401` unauthenticated, `404` patient not owned.

### PDF report

`GET /api/patients/:patientId/report?days=30` requires authentication and
patient ownership and uses the same optional `days` range as analytics. It
streams an `application/pdf` attachment with a `Content-Disposition` filename
and `Cache-Control: no-store`. Errors: `400` invalid `days`, `401`
unauthenticated, `404` patient not owned.

### Common errors

Invalid JSON returns `400`; a JSON body larger than 16 KB returns `413`.
Unknown API paths return `404`. Unexpected server failures return `500` with
a generic message. Production logs omit exception details; development logs
include diagnostic details. Validation and cast errors return a generic
production message rather than exposing internal values.

## Environment and local setup

Requirements: Node.js 22.12 or newer, npm, a MongoDB Atlas cluster/database user, and network access to the database. Vite 8 requires Node.js `^20.19.0 || >=22.12.0`; Node.js 22.12+ meets the frontend and backend dependency requirements.

| Variable | Project | Purpose |
| --- | --- | --- |
| `NODE_ENV` | Server | `development` locally; `production` on Render. |
| `PORT` | Server | Listener port; supplied by Render in production. |
| `MONGODB_URI` | Server | MongoDB connection string. Never commit its credentials. |
| `SESSION_SECRET` | Server | Session signing secret; production requires at least 32 characters. |
| `CLIENT_URL` | Server | Exact browser origin allowed by CORS and CSRF checks. |
| `VITE_API_URL` | Client | API base URL embedded at build time, including `/api`. Never place server secrets in a `VITE_` variable. |

Copy the example files and configure the server:

```powershell
Set-Location .\server
Copy-Item .env.example .env
# Set MONGODB_URI in server\.env; keep the file private.
npm install
npm run dev
```

In another terminal:

```powershell
Set-Location .\client
Copy-Item .env.example .env
npm install
npm run dev
```

Set `VITE_API_URL` in `client/.env` if the API is not at `http://localhost:5000/api`. In development, the server defaults to port `5000` and the client URL to `http://localhost:5173`. Production requires an explicit public HTTPS `CLIENT_URL` without a trailing slash and an explicit strong `SESSION_SECRET`.

The optional synthetic seed script can be run from `server/` with `npm run seed`; it creates/updates the separate unowned `PAT001` demonstration profile and does not run automatically.

### Atlas DNS note

In the current Windows environment, a fresh `npm start` using the system resolver failed with `querySrv ECONNREFUSED`; the local `npm run dev` command, which preloads the existing DNS bootstrap, connected to Atlas and passed `/health`. The production `npm start` command intentionally does not load that machine-specific resolver override, so Render uses its normal Linux DNS configuration. Never disable TLS verification or place database credentials in source files.

## Tests and checks

```powershell
Set-Location .\server
npm test
```

```powershell
Set-Location .\client
npm test
npm run lint
npm run build
```

Backend tests cover request validation, auth/CSRF/ownership middleware, date
ranges, synthetic seed data, report content and pagination, health status,
production configuration, session cookie options, and error handling.
Frontend tests cover history filtering and ordering. These unit tests do not
replace database-backed integration or production browser tests. A disposable
MongoDB database and deployed service URLs are required for those checks.

Production Vite builds require `VITE_API_URL` to be a public HTTPS API URL ending in `/api`; the build rejects missing or localhost values so a deployment cannot silently target a developer's machine.

## Deployment

Deployment configuration is prepared and a Git remote is configured, but no Render or Vercel deployment or production verification has been performed from this environment.

### Render backend

The root [render.yaml](render.yaml) specifies service root `server`, build command `npm ci`, start command `npm start`, Node runtime, and health check `/health`. Connect the repository in Render and set the following values in the Render dashboard:

- `MONGODB_URI`: Atlas connection string.
- `SESSION_SECRET`: unique random secret of at least 32 characters.
- `CLIENT_URL`: exact deployed Vercel origin.

Render supplies `PORT`; the blueprint sets `NODE_ENV=production`. Configure Atlas Network Access for the selected Render plan's required egress and restrict access; do not use an unrestricted `0.0.0.0/0` rule for production. The health endpoint returns only readiness status and does not expose database details.

### Vercel frontend

Import the repository into Vercel with project root `client`, build command `npm run build`, and output directory `dist`. Set the build-time variable `VITE_API_URL` to the deployed Render API URL ending in `/api`. [client/vercel.json](client/vercel.json) provides an SPA rewrite. Do not configure server-only secrets in Vercel.

After both services deploy, set Render's `CLIENT_URL` to the Vercel origin and redeploy the backend. The default Render and Vercel domains are cross-site; some browsers block third-party cookies. Custom frontend and API hostnames under the same registrable domain are preferable for reliable session behavior. Then test registration, login/logout, protected routes, symptom submission and validation, history ordering, analytics, PDF download, cross-account isolation, CORS/CSRF, and refresh/navigation using synthetic accounts. This repository does not claim that these production checks or deployments have occurred.

See [DEPLOYMENT.md](DEPLOYMENT.md) for the step-by-step deployment procedure.

## Important decisions and limitations

- Each account has a separate patient profile. Session ownership, not a supplied symptom `patientId`, determines data access.
- Authentication uses server-side sessions and CSRF protection rather than JWTs.
- Analytics average individual symptom severities by Asia/Kolkata date; dates without records are omitted.
- Symptom entries are embedded in a submission document. A compound patient/timestamp index supports history and date-range queries.
- Registration uses a MongoDB transaction, so the database must support transactions; MongoDB Atlas replica sets do.
- HealthTrack is a demonstration, not production healthcare infrastructure. It provides no diagnosis, treatment recommendations, prescriptions, clinician accounts, or identity verification.
- No MongoDB-backed end-to-end suite or verified application screenshots are included yet. Use synthetic data for manual testing and evidence.

## AI Usage & Developer Contributions

**AI Tools Used:** GitHub Copilot, OpenAI ChatGPT (GPT-6)

AI tools were used as development assistants throughout the HealthTrack
project for architecture planning, implementation guidance, code suggestions,
debugging, testing assistance, and technical documentation.

**Areas Where AI Assistance Was Used:**

- **Architecture & Planning:** Assistance with backend and frontend
  architecture, application structure, API design, and implementation planning.
- **Backend Development:** Code suggestions, REST API implementation guidance,
  validation, database integration, error handling, and debugging.
- **Frontend Development:** Assistance with React components, UI layout,
  styling, form validation, dashboard components, and Recharts-based symptom
  trend visualizations.
- **Testing & Debugging:** Assistance in identifying bugs, troubleshooting
  integration issues, suggesting test cases, and improving application
  reliability.
- **Documentation:** Assistance with README preparation, setup instructions,
  API documentation, architecture explanations, and deployment configuration.

**Developer Contributions & Responsibility:**

The project author actively worked on backend implementation, important UI
components and their alignment, application integration, debugging,
configuration, and other implementation tasks. AI-generated suggestions were
reviewed, adapted, and integrated as appropriate rather than being treated as
automatically correct. The developer retained responsibility for implementation
decisions, understanding the application, validating functionality, and final
project delivery. This disclosure describes the overall use of AI assistance
and does not imply that every individual change was AI-generated.

**Testing & Verification:**

The project author reports testing the application through backend and
frontend automated tests, production builds, database persistence checks, API
validation, and end-to-end browser workflows. AI tools assisted with parts of
the development and testing process; the reported verification results
represent checks performed on the application.

**Documentation Update:** GitHub Copilot was also used through its integration
in VS Code to review existing project documentation, consolidate the API and
architecture descriptions, and improve the README. No application code was
changed as part of that documentation-only update.

**Medical Disclaimer:** HealthTrack is a symptom-tracking and monitoring
application. It does not provide AI-based diagnosis, medical recommendations,
or treatment advice.
