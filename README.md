# HealthTrack

HealthTrack is a patient-facing symptom journal for recording symptoms and their individual severity, reviewing saved history, viewing daily average severity, and downloading a shareable PDF summary. It records patient-reported information only; it does not diagnose conditions or recommend treatment.

## Features

- Account registration, sign-in, and sign-out.
- A private patient profile is created for each registered account.
- Symptom-only health-log submissions with individual severity scores and server-generated timestamps.
- Patient-specific history and 30-calendar-day analytics grouped by the Asia/Kolkata date.
- Downloadable PDF reports with newest-first records.
- Responsive React dashboard with loading, empty, retry, and error states.
- A seed script for synthetic history on the separate, unowned `PAT001` profile.

## Technology

- **Frontend:** React 19, Vite 8, Axios, Recharts, Lucide React, CSS.
- **Backend:** Node.js, Express 5, Mongoose 9.
- **Database:** MongoDB Atlas.
- **Authentication:** bcrypt password hashing, MongoDB-backed HTTP-only sessions, CSRF tokens, and authentication rate limiting.
- **Reporting and dates:** PDFKit, `date-fns-tz`.
- **Quality checks:** Node.js built-in test runner, ESLint, Vite production build.

## Architecture and security model

The React application calls the Express REST API through Axios with credentialed requests. The server stores session data in MongoDB and sends an HTTP-only `healthtrack.sid` cookie (SameSite Lax, Secure in production). State-changing requests require a session-bound CSRF token from `GET /api/auth/csrf`. CORS allows only the configured `CLIENT_ORIGIN`.

Registration creates a user and a separate patient profile. Protected API requests derive that patient's ID from the authenticated session; a patient ID supplied in a URL must match the session-owned patient. Password hashes are excluded from normal user queries and API responses. The application does not implement a clinician account, sharing portal, or production identity verification. This authentication setup is a build-round demonstration and is not a claim of production-grade patient authentication or authorization.

The pre-existing synthetic `PAT001` profile is not linked to registered accounts. Existing health-log documents are not destructively migrated. If an old document contains a `medicines` property, that stored property is left untouched but is excluded from new schema writes, history responses, and generated reports.

## Project structure

```text
HealthTrack/
├── README.md
├── client/
│   ├── .env.example
│   └── src/
│       ├── components/       # Health history, log form, analytics chart
│       ├── context/          # Authenticated session state
│       ├── hooks/            # Shared React hooks
│       ├── pages/            # Sign-in, sign-up, dashboard, symptom form, history
│       ├── services/         # Axios client and API methods
│       ├── App.jsx
│       ├── App.css
│       └── main.jsx
└── server/
    ├── .env.example
    ├── config/               # MongoDB connection
    ├── controllers/          # Auth, patient, symptom, analytics, report APIs
    ├── middleware/           # Authentication, CSRF, validation, and errors
    ├── models/               # User, Patient, and DailyHealthLog schemas
    ├── routes/
    ├── scripts/seed.js
    ├── services/             # PDF report generation
    ├── tests/
    ├── utils/                # Date ranges, HTTP errors, query parsing
    └── server.js
```

## Requirements

- Node.js 22 (or a Node.js release supported by the installed Vite version).
- npm.
- A MongoDB Atlas cluster and database user.
- Network access from the development machine to Atlas.

The registration flow uses a MongoDB transaction, so the MongoDB deployment must support transactions (Atlas replica sets do). MongoDB is also used to persist HTTP sessions.

## MongoDB and environment setup

1. Create a MongoDB Atlas cluster and database user. Allow the development machine's IP in Atlas Network Access.
2. In a terminal at the project root, create the server environment file:

   ```powershell
   Set-Location .\server
   Copy-Item .env.example .env
   ```

3. Edit `server/.env` and set `MONGODB_URI` to the Atlas connection string. Set `SESSION_SECRET` to a unique random value of at least 32 characters for production. Keep credentials private; `.env` files are ignored by Git.
4. `PORT` defaults to `5000`; `CLIENT_ORIGIN` defaults to `http://localhost:5173`. Configure `CLIENT_ORIGIN` to the exact browser origin that serves the client.
5. To configure the frontend API URL, copy `client/.env.example` to `client/.env` and update `VITE_API_BASE_URL` if the API is not at `http://localhost:5000/api`.

For development only, the server can generate an ephemeral session secret when `SESSION_SECRET` is absent; sessions will not survive a server restart. Production startup requires an explicitly configured secret. Never use a public or shared secret.

### Atlas DNS connection troubleshooting

If startup reports `querySrv ECONNREFUSED` for `_mongodb._tcp...`, Node.js cannot resolve the Atlas SRV record through the current DNS/network configuration. Check whether the network or VPN blocks DNS queries and verify the Atlas hostname in `server/.env`. On Windows, test SRV lookup with:

```powershell
Resolve-DnsName -Name "_mongodb._tcp.<your-cluster-host>" -Type SRV
```

If SRV lookups are blocked but the Atlas hosts are reachable, copy Atlas's **standard `mongodb://` connection string** from its Connect/Drivers page into `MONGODB_URI`. Do not construct it by simply replacing `mongodb+srv://` with `mongodb://`; the standard URI includes the required replica-set hosts and options. Keep its credentials private.

## Install and run

Install dependencies in separate terminals:

```powershell
Set-Location .\server
npm install
```

```powershell
Set-Location .\client
npm install
```

Start the backend after configuring `server/.env`:

```powershell
Set-Location .\server
npm run dev
```

Start the frontend in another terminal:

```powershell
Set-Location .\client
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). Create an account on the sign-up page, or sign in with an existing account.

## Seed synthetic history

Run this manually from `server/` after configuring MongoDB:

```powershell
npm run seed
```

The script upserts the fictional `PAT001` / Aarav Sharma profile and creates 30 dated symptom submissions. These records are synthetic examples, not actual medical history. Re-running the script updates records marked `source: "seed"` for `PAT001`; it does not delete user-created records. The seeded profile is deliberately unowned and is not exposed to newly registered accounts. Seeding does not run automatically when the server starts.

## Data model

### User

Stores the user's name, unique normalized email, and bcrypt password hash. The password hash is not selected in ordinary queries and is never returned by the API.

### Patient

Stores a unique `patientId`, patient `name`, optional unique `ownerUserId`, and `createdAt`. Registered users each receive a new owned profile; the synthetic `PAT001` profile remains unowned.

### DailyHealthLog

Each document represents one symptom submission and stores a `patientId`, backend-generated `timestamp`, one or more `{ description, severity }` symptom entries, `createdAt`, and an optional internal `source`. Descriptions are trimmed and limited to 120 characters; severity must be an integer from 1–10. A compound `{ patientId, timestamp }` index supports patient-specific date queries. Multiple submissions on one calendar date are allowed.

New records contain no medicine data. Older database documents are not migrated or deleted; any legacy `medicines` property is excluded from API history and PDF queries.

## REST API

JSON responses use `{ "success": true, "data": ... }` on success and `{ "success": false, "error": { "message": ... } }` for API errors. Unexpected server errors return a generic message.

| Method and path | Authentication | Description |
| --- | --- | --- |
| `GET /api/auth/csrf` | No | Initialize a session and return a CSRF token. |
| `POST /api/auth/register` | CSRF token | Create an account and its private patient profile. |
| `POST /api/auth/login` | CSRF token | Sign in and regenerate the session. |
| `GET /api/auth/me` | Yes | Get the authenticated user and owned patient profile. |
| `POST /api/auth/logout` | Yes, CSRF token | Invalidate the session and clear its cookie. |
| `GET /api/patients/current` | Yes | Get the authenticated user's patient profile. |
| `POST /api/symptoms` | Yes, CSRF token | Create a symptom-only health-log submission. |
| `GET /api/patients/:patientId/symptoms` | Yes, own patient only | Get history in oldest-first order. |
| `GET /api/patients/:patientId/analytics?days=30` | Yes, own patient only | Get daily average symptom severity. |
| `GET /api/patients/:patientId/report?days=30` | Yes, own patient only | Download a PDF for the requested date range. |

Authentication routes are rate-limited. Protected endpoints derive ownership from the session; changing a URL to another patient's ID returns 404. `days` defaults to 30 and must be an integer from 1 to 365.

### Authentication requests

Before registration, login, or logout, request the CSRF token and preserve the returned session cookie:

```http
GET /api/auth/csrf
```

Include the returned token as `X-CSRF-Token` on state-changing requests. Registration accepts `name`, `email`, `password`, and `confirmPassword`; login accepts `email` and `password`. Registration passwords must be 8–128 characters and include an uppercase letter, a lowercase letter, a number, and a symbol. Authentication failures use a generic invalid-credentials message.

### Create a health log

```http
POST /api/symptoms
Content-Type: application/json
X-CSRF-Token: <session-bound-token>
```

```json
{
  "symptoms": [
    { "description": "Headache", "severity": 8 },
    { "description": "Fever", "severity": 6 }
  ]
}
```

The authenticated patient is inferred from the session. Do not send a `patientId` or timestamp. Each submission must contain one or more symptoms with nonempty descriptions of at most 120 characters and integer severity values from 1 to 10; the server generates its timestamp. Successful creation returns HTTP 201 and the saved record.

### Analytics calculation

For each Asia/Kolkata calendar date, HealthTrack averages every symptom severity across all submissions for the patient on that date. Dates without entries are omitted, not filled with zero. The range is the current local calendar date plus the preceding `days - 1` dates, and future timestamps are excluded.

### PDF report

The PDF covers the same inclusive calendar range, groups multiple submissions by local date while retaining each submission's time and symptom entries, and displays dates newest first. It includes a daily average severity chart, patient details, symptoms and individual severity values, page numbers, and a disclaimer that it is not a diagnosis or prescription. Reports contain no medicine details and are intended for patients to download and share outside the application.

## Testing

Run backend unit tests:

```powershell
Set-Location .\server
npm test
```

Run frontend history filtering and ordering tests:

```powershell
Set-Location .\client
npm test
```

Run frontend lint and production-build checks:

```powershell
Set-Location .\client
npm run lint
npm run build
```

The automated backend tests cover authentication middleware, CSRF enforcement, ownership checks, request validation, synthetic seed-date generation, Asia/Kolkata calendar boundaries, report patient details and ordering, legacy medicine-field exclusion, empty reports, and multi-page pagination. Unit tests do not require a live MongoDB instance.

Database-backed API and browser checks require a configured Atlas connection and a running client/server. For manual integration checks, verify registration and sign-in, duplicate-email and invalid-credential handling, logout, protected-route redirects, symptom creation, history, analytics, PDF download, and isolation between two accounts.

## Limitations

- This is a demonstration application, not production healthcare infrastructure. Use a reviewed identity, privacy, access-control, deployment, logging, and incident-response design before handling real patient information.
- A registered account has a password-protected session, but this does not establish a patient's real-world identity.
- Existing synthetic `PAT001` records are not automatically linked or exposed to registered accounts. Any future account-linking migration needs an explicit, reviewed strategy.
- HealthTrack does not provide diagnoses, treatment recommendations, prescriptions, clinician accounts, appointment booking, or direct messaging.
- Seed history is synthetic and must not be interpreted as actual health history.

## AI-tool usage disclosure

GitHub Copilot (an AI assistant using Copilot SDK in VS Code) assisted with implementation, debugging, test development, and documentation. The application contains no AI diagnosis or medical recommendation feature. The project owner should review and understand the code and independently verify the application before presenting or deploying it.
