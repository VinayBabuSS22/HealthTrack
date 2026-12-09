# HealthTrack Architecture

## System overview

```mermaid
flowchart LR
  Browser[React + Vite browser app]
  API[Express REST API]
  Mongo[(MongoDB Atlas)]
  PDF[PDFKit report service]

  Browser -->|Axios, credentialed requests, CSRF header| API
  API -->|Mongoose queries and transactions| Mongo
  API --> PDF
  PDF -->|PDF response| Browser
```

In production the frontend and API are deployed separately. The browser sends
requests to the configured `VITE_API_URL`; the API only allows the exact
`CLIENT_URL` and enables credentialed CORS.

## Frontend

The Vite entry point renders the React application and provides the router and
authentication context. [App.jsx](../client/src/App.jsx) selects public sign-in
and sign-up routes or the authenticated layout and protected pages. The
authentication context retrieves the session profile during startup and
coordinates sign-in and sign-out.

Page components use the API modules in `client/src/services/`. The shared Axios
instance includes credentials, a timeout, and handling for expired
authentication. Symptom forms obtain a CSRF token before state-changing
requests. Dashboard history and analytics are fetched for the authenticated
patient; the history page applies its date filter and sorts oldest first.

## Backend

[server.js](../server/server.js) loads environment configuration, applies
Helmet, CORS, request logging and JSON body limits, connects to MongoDB, then
configures sessions and API routes. Routes delegate to controllers and
middleware for authentication, CSRF, ownership checks, validation, and error
responses. PDF layout and rendering are handled in
[reportService.js](../server/services/reportService.js).

The server listens on `0.0.0.0` and the hosting platform's `PORT`. `GET /health` returns
`200` with `{"status":"ok"}` when Mongoose is connected, or `503` with
`{"status":"unavailable"}` otherwise. It does not expose database details.

## Authentication and patient isolation

Passwords are hashed with bcrypt. Sign-in regenerates the session; session
records are stored in MongoDB. The session cookie is HTTP-only, `SameSite=Lax`
in local development, and `SameSite=None; Secure` in production to support the
separate Vercel and Render origins. Production startup requires a 32-character
session secret and an exact public HTTPS `CLIENT_URL`.

The client first calls `GET /api/auth/csrf`. The server stores a random
session-bound CSRF token and returns it to the client. Registration, login,
logout, and symptom creation include that token in `X-CSRF-Token`. The server
also rejects a state-changing request whose `Origin` differs from
`CLIENT_URL`.

The default Render and Vercel hostnames are cross-site, so production uses a
cross-site cookie. Some browsers or privacy settings may block third-party
cookies; custom frontend and API hostnames under the same registrable domain
are preferable for more reliable sessions.

Registration creates the user and a separate patient profile in a MongoDB
transaction. For authenticated requests, middleware loads the user and that
user's patient profile from the session identity. Read routes that contain a
patient ID require it to match the session-owned patient; symptom creation
derives the patient ID on the server and does not accept a client-supplied ID.

## MongoDB data model

- **User:** normalized unique email, name, bcrypt password hash (excluded from
  ordinary reads), and timestamps.
- **Patient:** unique patient ID, name, and a unique optional owner user ID.
  The optional owner permits the separate, unowned synthetic seed profile.
- **DailyHealthLog:** patient ID, server-generated timestamp, one or more
  symptom entries (`description`, integer `severity` from 1–10), creation time,
  and optional internal source. A compound patient/timestamp index supports
  history and date-range queries.

Registration uses a transaction, so the MongoDB deployment must support
transactions (MongoDB Atlas replica sets do). Symptoms are embedded in a
submission document; multiple submissions may share a calendar date.

## Symptom submission and retrieval

`POST /api/symptoms` accepts one or more symptom entries. Middleware rejects
unknown fields, blank descriptions, descriptions over 120 characters, and
severity values that are not integers from 1–10. The controller adds the
authenticated patient's ID; Mongoose supplies the timestamp. History queries
filter by that patient and sort ascending by timestamp, then ID.

## Analytics

The analytics controller filters records to the requested calendar range,
unwinds symptom entries, and groups their individual severity values by
Asia/Kolkata date. It returns each date's average and count, ordered by date.
Dates without symptoms are omitted. The date range includes today and the
preceding `days - 1` local calendar dates, excludes future timestamps, and
defaults to 30 days.

## PDF reports

The report controller applies the same patient ownership and calendar-range
checks, queries records newest first, excludes the legacy `medicines` field,
then passes the records and patient profile to PDFKit rendering. The report
includes patient details, symptom descriptions and severity, a daily-average
chart, page numbers, and a non-diagnosis disclaimer. The result is streamed as
an attachment with `Cache-Control: no-store`.

## Verification scope

Automated tests cover validation, middleware, calendar calculations, report
content, and PDF pagination. They do not replace database-backed integration
tests or production browser tests. Those checks require a disposable MongoDB
database and deployed service URLs.
