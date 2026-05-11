# Crossroads Sign Out App (backend)

REST API for a digital campus sign-out system at Crossroads School for Arts & Sciences. Replaced the paper slip system
that students used to sign out for off-campus lunch.

> **Status:** decommissioned by the school in 2025. The repo is now public for posterity. The service ran in production
> from May 2022 through June 2025 and was used by roughly 1,200 students.

Frontend repo: https://github.com/tuckerritti/xrds-signout-frontend

## Why this exists

Every day before lunch, students had to wait in a long line in the office to sign a paper slip before leaving campus.
The school went through about 29,000 slips per year.

The first version of this app was built as an MVP in spring 2022 and piloted that fall. The original frontend was plain
HTML and was rewritten in React partway through for performance, after which a phone-based request flow was added so
students could request a sign-out from their phone instead of standing in line. Once that rolled out to the senior
class, the sign-out line got dramatically shorter.

## Features

- Students request a sign-out (lunch or full day) from their phone or browser.
- Admin users approve requests and mark students as signed out or signed back in.
- Every sign-out is recorded with the student, the admin who processed it, timestamps out and in, and an optional note.
- A kiosk endpoint lets a shared check-in device sign students back in without a session, authenticated with a static
  API key.
- Google OAuth restricted to `@xrds.org` email addresses.

There are two roles, controlled by a boolean `admin` flag on the user record: regular users (students) and admins (
faculty/staff).

## Getting started

### Prerequisites

- Node.js
- MongoDB Database

### Installation

```bash
npm install
```

### Environment variables

Create a `.env` file in the repo root. The keys read in `src/config.ts`:

| Variable               | Required             | Description                                                                                                |
|------------------------|----------------------|------------------------------------------------------------------------------------------------------------|
| `PORT`                 | no                   | Port the server listens on. Defaults to `3000`.                                                            |
| `NODE_ENV`             | no                   | Set to `production` to enable Sentry and disable the local HTTPS devcert.                                  |
| `SITE_URL`             | yes                  | Hostname of the frontend (no protocol). Used for the CORS allowlist and as the Google OAuth redirect host. |
| `DB_URL`               | yes                  | MongoDB connection string. Used for both Mongoose and the session store.                                   |
| `SESSION_SECRET`       | yes                  | Secret used to sign session cookies.                                                                       |
| `GOOGLE_CLIENT_ID`     | yes                  | Google OAuth 2.0 client ID.                                                                                |
| `GOOGLE_CLIENT_SECRET` | yes                  | Google OAuth 2.0 client secret.                                                                            |
| `API_KEY`              | yes (for `/kiosk/*`) | Shared secret for the kiosk sign-in endpoint. Sent by the kiosk in the `X-Kiosk-Key` header.               |
| `SENTRY_DSN`           | no                   | Sentry DSN. Only read when `NODE_ENV=production`.                                                          |

### Run locally

In development the server generates a local HTTPS cert with `devcert` (you may be prompted for your sudo password the
first time so `devcert` can install a root certificate). The cookie is set with `secure: true`, so HTTPS is required
even locally.

```bash
npm run start-dev    # nodemon on src/app.ts, with HTTPS via devcert
npm run build        # clean dist/ and compile to JavaScript
npm start            # run the built code at dist/app.js
```

In production, the app expects to sit behind a reverse proxy that terminates TLS (`trust proxy` is enabled in
`src/app.ts`).
