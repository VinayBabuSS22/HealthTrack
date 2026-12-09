# HealthTrack API

## Base URL and request conventions

Local development uses `http://localhost:5000/api`. The production API origin
is assigned by the hosting platform. JSON API success responses use
`{"success":true,"data":...}`. JSON errors use
`{"success":false,"error":{"message":"..."}}`.

The API uses a MongoDB-backed session cookie named `healthtrack.sid`. Browser
requests must include credentials. Requests that change state also require the
session-bound token in `X-CSRF-Token`. The server permits only its configured
`CLIENT_URL`.

Authentication endpoints are limited to 10 attempts per 15-minute window.
Unless noted otherwise, protected routes return `401` when the request has no
valid authenticated session.

### `GET /health`

Public Render readiness endpoint, outside the `/api` prefix. Returns
`200 {"status":"ok"}` when MongoDB is connected, or
`503 {"status":"unavailable"}` otherwise. It does not expose database details.

## Authentication

### `GET /api/auth/csrf`

No authentication required. Initializes a session if needed and returns a
token for subsequent state-changing requests.

**Success `200`:**

```json
{
  "success": true,
  "data": { "csrfToken": "session-bound-token" }
}
```

The token is not a bearer authentication credential; the session cookie must
also accompany the request.

### `POST /api/auth/register`

Requires `X-CSRF-Token`.

```json
{
  "name": "Aarav Sharma",
  "email": "aarav@example.test",
  "password": "StrongPass123!",
  "confirmPassword": "StrongPass123!"
}
```

Passwords must be 8–128 characters and contain uppercase, lowercase, numeric,
and symbol characters. Names are 2–80 characters. Unknown fields are rejected.

**Success `201`:** returns `data.user` (`userId`, `name`, `email`),
`data.patient` (`patientId`, `name`), and a new `data.csrfToken`; the session
cookie is set.

**Errors:** `400` invalid input, `403` invalid/missing CSRF token, `409` email
already registered, `429` rate limit.

### `POST /api/auth/login`

Requires `X-CSRF-Token`.

```json
{ "email": "aarav@example.test", "password": "StrongPass123!" }
```

**Success `200`:** returns the public user, owned patient profile, and a
rotated CSRF token; the session is regenerated.

**Errors:** `400` malformed input, `401` invalid credentials,
`403` invalid/missing CSRF token, `429` rate limit. Credential failures use a
generic message.

### `GET /api/auth/me`

Requires authentication.

**Success `200`:** returns `data.user` (`userId`, `name`, `email`) and
`data.patient` (`patientId`, `name`).

### `POST /api/auth/logout`

Requires authentication and `X-CSRF-Token`.

**Success `204`:** session invalidated and cookie cleared.

**Errors:** `401` unauthenticated, `403` invalid/missing CSRF token.

## Patient profile

### `GET /api/patients/current`

Requires authentication.

**Success `200`:** returns the current session-owned patient profile in `data`.

## Symptoms

### `POST /api/symptoms`

Requires authentication and `X-CSRF-Token`. The patient ID and timestamp are
server-controlled and must not be sent.

```json
{
  "symptoms": [
    { "description": "Headache", "severity": 8 },
    { "description": "Fever", "severity": 6 }
  ]
}
```

One or more symptoms are required. Descriptions must be nonempty and no longer
than 120 characters. Severity must be an integer from 1 through 10. Unexpected
fields are rejected.

**Success `201`:** returns the saved health-log document in `data`, with the
authenticated patient's ID and server-generated timestamp.

**Errors:** `400` invalid input, `401` unauthenticated, `403` invalid/missing
CSRF token.

### `GET /api/patients/:patientId/symptoms`

Requires authentication and the path ID must match the session-owned patient.

**Success `200`:** returns an array of the patient's health-log documents,
sorted oldest first. An empty history returns an empty array.

**Errors:** `401` unauthenticated, `404` patient ID is not owned by the session.

## Analytics

### `GET /api/patients/:patientId/analytics?days=30`

Requires authentication and patient ownership. `days` is optional, defaults to
30, and must be an integer from 1 to 365.

**Success `200`:** returns an array ordered by local date:

```json
{
  "success": true,
  "data": [
    { "date": "2026-12-01", "averageSeverity": 6.5, "symptomCount": 2 }
  ]
}
```

Dates without records are omitted. The average includes each symptom entry on
the date. The date range uses Asia/Kolkata calendar days and excludes future
timestamps.

**Errors:** `400` invalid `days`, `401` unauthenticated, `404` patient not owned.

## PDF report

### `GET /api/patients/:patientId/report?days=30`

Requires authentication and patient ownership. Uses the same optional `days`
range as analytics.

**Success `200`:** streams an `application/pdf` attachment with a
`Content-Disposition` filename and `Cache-Control: no-store`.

**Errors:** `400` invalid `days`, `401` unauthenticated, `404` patient not owned.

## Common errors

Invalid JSON returns `400`; a JSON body larger than 16 KB returns `413`.
Unknown API paths return `404`. Unexpected server failures return `500` with a
generic message. Production logs omit exception details; development logs
include diagnostic details. Validation and cast errors return a generic message
in production rather than exposing internal values.
