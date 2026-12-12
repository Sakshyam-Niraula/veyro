# VEYRO API deployment

## Runtime

The API requires a normal Linux container with Python 3.11, FFmpeg and FFprobe. The repository Dockerfile installs these dependencies and runs Uvicorn with one worker.

The API uses an in-memory job queue, so do not increase the worker count or run multiple replicas without first moving jobs to a shared queue. SQLite and uploaded/generated media must live on persistent storage.

## Persistent storage

Mount a durable volume at `/data`. The container stores the SQLite database, uploads, rendered clips, thumbnails and downloaded Whisper model cache there.

Do not use ephemeral container filesystems for a real deployment. Losing the volume loses project records and media.

## Environment

- `VEYRO_STORAGE_DIR=/data/storage`
- `VEYRO_DB_PATH=/data/storage/veyro.db`
- `VEYRO_MAX_UPLOAD_MB=500`
- `VEYRO_WHISPER_MODEL=tiny`
- `VEYRO_CORS_ORIGINS=https://YOUR-PAGES-DOMAIN.pages.dev`
- `HF_HOME=/data/huggingface`

Set CORS to the exact deployed frontend origin(s); do not use a wildcard for a credentialed deployment.

## Local container test

From the repository root:

```bash
docker compose up --build
```

Then check `http://localhost:8000/api/health` and `http://localhost:8000/docs`.

## Important launch security limitation

The current API has no user authentication or per-user project authorization. Project IDs are not a substitute for access control. Do not expose this API publicly or connect it to a public frontend with real user uploads until authentication, authorization, request rate limits, upload quotas and abuse controls are implemented.

The processing queue is in-memory and single-process. A restart interrupts active jobs; VEYRO marks those jobs failed at startup so users can retry. A durable queue is needed before running multiple replicas or promising reliable long-running processing.

## Hosting requirements

This backend needs native FFmpeg/FFprobe subprocesses, local writable storage and a persistent volume. A static frontend hosting product alone cannot run it. Choose a container host that explicitly supports persistent disks and long-running processes, and verify its free-tier limits before relying on it.
