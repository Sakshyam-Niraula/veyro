# VEYRO production deployment

VEYRO's frontend is a Vite SPA. Its backend is a long-running Python/FastAPI worker that requires native FFmpeg/FFprobe, CPU/RAM for transcription, and persistent writable storage. Do not deploy the backend as a serverless function or to ephemeral storage.

## Required backend environment

Set these values in the backend host's secret/environment settings. Never commit them to Git:

- `VEYRO_ENV=production`
- `VEYRO_AUTH_SECRET`: a unique random secret of at least 32 characters (generate with `python -c "import secrets; print(secrets.token_urlsafe(48))"`)
- `VEYRO_ADMIN_EMAIL`: the one administrator's sign-in email
- `VEYRO_ADMIN_PASSWORD`: a unique password of at least 12 characters
- `VEYRO_STORAGE_DIR=/data/storage`
- `VEYRO_DB_PATH=/data/storage/veyro.db`
- `VEYRO_CORS_ORIGINS=https://YOUR-FRONTEND-DOMAIN`
- `VEYRO_MAX_UPLOAD_MB=500`

Attach a persistent disk mounted at `/data`. Use one backend instance and one Uvicorn worker: the current processing queue is in-process and SQLite is single-instance. Back up the persistent disk and database. HTTPS is mandatory.

## Frontend

Deploy the `frontend` directory as a Vite project (Node 20), build with `npm ci && npm run build`, output `dist`. Set `VITE_API_BASE` to the HTTPS backend origin. Add the exact frontend origin to `VEYRO_CORS_ORIGINS` on the backend.

## Security model

This release uses a single-owner administrator account. Public sign-up is intentionally disabled. Every API route except health and login requires a signed 24-hour bearer session. The API applies login attempt throttling per process. Do not use this configuration as a multi-tenant public SaaS; multi-user accounts, per-user quotas and isolated storage require a separate ownership model and durable job queue.

## Operational constraints

The backend must run as a container with FFmpeg/FFprobe and persistent disk. Do not scale horizontally or increase Uvicorn workers until the job queue and storage are moved to shared durable services. Set host-level request/body limits and rate limits, monitor disk space, and test a full upload/transcription/render/download cycle before accepting real users.

## Local container

Use Docker Compose with a persistent volume. Configure the required secrets in a local untracked `.env` file before starting.
