# VEYRO production deployment

VEYRO's frontend is a Vite SPA. Its backend is a long-running Python/FastAPI worker requiring native FFmpeg/FFprobe, CPU/RAM for transcription, and persistent writable storage. Do not deploy the backend as a serverless function or to ephemeral storage.

## Backend environment

Set these in the backend host's secret/environment settings. Never commit secrets to Git:

- `VEYRO_ENV=production`
- `VEYRO_AUTH_SECRET`: unique random secret, at least 32 characters (generate with `python -c "import secrets; print(secrets.token_urlsafe(48))"`)
- `VEYRO_ADMIN_EMAIL`: administrator sign-in email
- `VEYRO_ADMIN_PASSWORD`: unique password, at least 12 characters
- `VEYRO_STORAGE_DIR=/data/storage`
- `VEYRO_DB_PATH=/data/storage/veyro.db`
- `VEYRO_CORS_ORIGINS=https://YOUR-PROJECT.pages.dev`
- `VEYRO_MAX_UPLOAD_MB=500`

Attach a persistent disk mounted at `/data`. Use one backend instance and one Uvicorn worker: the current processing queue is in-process and SQLite is single-instance. Back up the disk and database. HTTPS is mandatory.

## Cloudflare Pages frontend and same-origin API proxy

The repository includes a Pages Function at `frontend/functions/api/[[path]].ts`. It forwards `/api/*` requests to the Python backend and relays the HttpOnly session cookie through the Pages hostname. This avoids relying on third-party cookies between unrelated frontend/backend domains.

Create a Pages project connected to `Sakshyam-Niraula/veyro` with:

- Root directory: `frontend`
- Build command: `npm ci && npm run build`
- Build output: `dist`
- Node.js: 20
- Runtime environment variable: `VEYRO_BACKEND_URL=https://YOUR-BACKEND-HOST`

Keep `VITE_API_BASE` empty so the frontend uses the same-origin `/api` proxy. Configure the backend's `VEYRO_CORS_ORIGINS` with the exact Pages production origin. Pages Functions source must remain in the project root's `functions/` directory (not inside `dist/`); `public/_routes.json` limits Function invocations to `/api/*`.

## Security model

This version uses one administrator account; public sign-up is disabled. Every API route except health and login requires a signed 24-hour HttpOnly session cookie. Mutating cookie requests are checked against the configured origin allowlist. Login attempts are throttled per process. Do not use this as a multi-tenant public SaaS; multiple accounts, per-user quotas and isolated storage require a separate ownership model and durable job queue.

## Operational constraints

The backend must run as a container with FFmpeg/FFprobe and persistent disk. Do not scale horizontally or increase Uvicorn workers until the job queue and storage move to shared durable services. Configure host-level request/body limits and rate limits, monitor disk space, and test a full upload/transcription/render/download cycle before accepting real users.

## Local container

Create an untracked `.env` file based on `.env.example` with the required secrets before running Docker Compose.
