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

The React application calls the Express API through Axios with credentialed requests. The backend stores sessions in MongoDB. Its HTTP-only `healthtrack.sid` cookie uses `SameSite=Lax` in development and `SameSite=None; Secure` in production to support the separate Vercel and Render origins. State-changing requests require a session-bound CSRF token. CORS and CSRF origin checks use the configured frontend origin.

Authenticated API requests resolve the patient's identity from the session; a client-supplied patient ID cannot select another account's records. Password hashes are excluded from ordinary reads and API responses. The application does not implement clinician accounts or real-world identity verification. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for system and data flows.

## Repository layout

```text
HealthTrack/
├── client/                 # React/Vite app, pages, components, API services
│   ├── .env.example
│   └── vercel.json
├── server/                 # Express API, models, middleware, tests
│   └── .env.example
├── docs/
│   ├── API.md
│   ├── ARCHITECTURE.md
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

API methods, authentication requirements, request and response shapes, status codes, and query parameters are documented in [docs/API.md](docs/API.md). JSON responses use `{ "success": true, "data": ... }` on success and `{ "success": false, "error": { "message": ... } }` for errors.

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

Backend tests cover request validation, auth/CSRF/ownership middleware, date ranges, synthetic seed data, report content, health status, and pagination. Frontend tests cover history filtering and ordering. These unit tests do not replace database-backed integration or production browser tests.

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
- HealthTrack is a demonstration, not production healthcare infrastructure. It provides no diagnosis, treatment recommendations, prescriptions, clinician accounts, or identity verification.
- No MongoDB-backed end-to-end suite or verified application screenshots are included yet. Use synthetic data for manual testing and evidence.

## AI Usage

GitHub Copilot, using Copilot SDK in VS Code, assisted with planning and architecture discussions, code changes, debugging, refactoring, UI/UX work, test development, and documentation. No separate ChatGPT coding tool was used for this repository. Implementation decisions remain the developer's responsibility. Local unit tests, lint, and builds were run; database-backed registration and production deployment were not independently verified. HealthTrack itself has no AI diagnosis or medical recommendation feature.
