# HealthTrack Deployment Guide

This guide covers deploying the existing Express API to Render and the Vite
client to Vercel. The repository contains deployment configuration, but hosting
accounts, production secrets, and live services must be configured by an
authorized project owner. No deployment is claimed as complete by this guide.

## Prerequisites

- A GitHub repository containing the project.
- A MongoDB Atlas cluster and database user.
- Render and Vercel accounts connected to the GitHub repository.
- Node.js 22.12+ and npm for local verification. Vite 8 declares Node.js
  `^20.19.0 || >=22.12.0`; the package manifests do not pin an exact runtime
  patch version.
- Synthetic accounts and symptom data for production smoke tests.

Never use real patient information for testing. Do not commit `.env` files,
database connection strings, session secrets, or credentials.

## Prepare GitHub

1. Review `git status` and confirm only intended project files are included.
2. Verify `.env` files are ignored and `.env.example` files remain tracked.
3. Push the intended branch to the GitHub repository.
4. In Render and Vercel, grant access only to the required repository.

## Configure MongoDB Atlas

1. Create or select an Atlas cluster; the application requires transaction
   support for account registration.
2. Create a database user with only the permissions required by this
   application.
3. In Atlas, open **Connect → Drivers** and copy the application connection
   string. Replace its username/password placeholders in the Render dashboard
   only; do not put the resulting URI in this repository.
4. Configure Atlas **Network Access** to allow the Render service's outbound
   addresses. Check the addresses for the selected Render plan and prefer a
   stable egress option or private connectivity where available. Do not weaken
   access control or disable TLS verification to work around DNS/network
   problems.

## Deploy the backend to Render

Create a Web Service from the repository. The checked-in [render.yaml](render.yaml)
specifies:

- Runtime: Node.js.
- Root directory: `server`.
- Build command: `npm ci`.
- Start command: `npm start` (`node server.js`).
- Health-check path: `/health`.

Render supplies `PORT`; the server listens on `0.0.0.0` and uses port `5000`
only as its local fallback. The production start command uses the host's normal
DNS resolver and does not preload the local Windows DNS workaround.
Ensure the Node.js version selected for the service is 22.12 or newer (or
another version satisfying Vite's engine range); the blueprint does not pin an
exact Node.js release.

Set these Render environment variables manually:

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` (set by the blueprint) |
| `MONGODB_URI` | Atlas connection string from the Drivers page |
| `SESSION_SECRET` | Unique random value with at least 32 characters |
| `CLIENT_URL` | Exact public frontend origin, without a trailing slash |

Generate a session secret locally with
`node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"`,
then enter it directly in Render. Do not store it in Git or Vercel. The service
will not start in production unless its session secret and HTTPS frontend URL
are valid. Database connection failures prevent startup; `/health` reports
`503` unless Mongoose is connected.

After deployment, note the Render service URL, for example
`https://<service-name>.onrender.com`. Confirm that
`https://<service-name>.onrender.com/health` returns
`{"status":"ok"}` before configuring the client.

## Deploy the frontend to Vercel

Import the same GitHub repository as a Vercel project and set:

- Root directory: `client`.
- Framework preset: Vite (or allow Vercel to detect it).
- Build command: `npm run build`.
- Output directory: `dist`.
- Environment variable `VITE_API_URL` for Production and Preview as
  appropriate: `https://<service-name>.onrender.com/api`.

The public API URL must use HTTPS and end in `/api`. The Vite production build
rejects a missing, localhost, or non-HTTPS API URL. [client/vercel.json](client/vercel.json)
provides the single-page application fallback for client-side routes. Never
place server secrets in Vercel or in a `VITE_` variable.

## Connect the services

1. Copy the exact Vercel production origin, such as
   `https://<project-name>.vercel.app`.
2. Set Render's `CLIENT_URL` to that origin, with no trailing slash, then
   redeploy the backend.
3. Confirm `VITE_API_URL` points to the Render API and redeploy the frontend.
4. Verify the browser sends credentials and receives the `healthtrack.sid`
   cookie. The API uses credentialed CORS, HTTP-only `SameSite=None; Secure`
   production cookies, and session-bound CSRF tokens.

The default Render and Vercel domains are cross-site. Some browsers or privacy
settings block third-party cookies even with secure cookie settings. If session
cookies are blocked, configure custom frontend and API hostnames under the same
registrable domain, update `CLIENT_URL`, and redeploy. Do not solve cookie
problems by allowing wildcard CORS or disabling CSRF.

## Production verification

Use synthetic accounts and records only. Verify each step against the public
URLs; a local build or unit test is not a substitute for production testing.

1. Open the Vercel URL and refresh a nested client-side route.
2. Confirm Render `/health` returns `200` and `{"status":"ok"}`.
3. Register a synthetic account, sign in, and sign out.
4. Confirm protected routes reject unauthenticated requests.
5. Submit valid symptom data; confirm blank descriptions and severity outside
   1–10 are rejected.
6. Confirm history ordering, analytics, and PDF download.
7. Use a second synthetic account to verify patient data isolation.
8. Check browser network responses for CORS/CSRF failures and confirm refresh
   preserves the authenticated session.

## Troubleshooting

- **Render service is unhealthy:** inspect the Render service logs privately;
  verify `MONGODB_URI`, Atlas network access, and database availability. The
  health endpoint intentionally does not expose connection details.
- **Atlas `querySrv` DNS failure:** verify Atlas hostname and outbound DNS
  access from the hosting environment. Render production startup does not use
  the local resolver override. Do not disable TLS validation.
- **Production build rejects `VITE_API_URL`:** set it in Vercel to the public
  HTTPS Render URL ending in `/api`, then rebuild.
- **CORS or CSRF `403`:** set `CLIENT_URL` to the exact Vercel origin with no
  trailing slash and redeploy the API. Do not use wildcard origins.
- **Sign-in succeeds but refresh loses the session:** inspect whether the
  browser blocked the cross-site session cookie. Consider same-site custom
  hostnames and verify HTTPS on both services.
- **Client routes return `404` after refresh:** confirm Vercel project root is
  `client` and that the checked-in SPA rewrite is active.

## Redeploy

Push reviewed changes to the connected branch. Render and Vercel will rebuild
from their configured roots and commands. If an environment variable changes,
update it in that provider's dashboard and trigger a new deployment; Vite
variables are embedded at build time, so changing `VITE_API_URL` requires a
frontend rebuild. Re-run the production verification checklist after changes
to authentication, cookies, CORS, CSRF, database access, or deployment settings.
