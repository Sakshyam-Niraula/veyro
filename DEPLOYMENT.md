# VEYRO deployment

## Cloudflare Pages (frontend)

Connect the GitHub repository `Sakshyam-Niraula/veyro` to Cloudflare Pages and use:

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Root directory | `frontend` |
| Framework preset | Vite |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node.js | 20 |

No frontend environment variables are required to publish the interface. The app defaults to a same-origin API path when `VITE_API_BASE` is unset.

The `public/_redirects` file provides SPA route fallback. The `public/_headers` file adds basic browser security and asset caching headers.

## Important: frontend versus AI processing

Cloudflare Pages can publish the React/Vite interface, but it does not run this repository's Python FastAPI service, FFmpeg, or Faster-Whisper worker as-is. The deployed interface will therefore need a separately hosted, reachable backend before upload, transcription, and clip generation can work online.

Do not set `VITE_API_BASE` to a placeholder URL. Set it only after a compatible backend has been deployed and its CORS policy allows the Pages site origin.

## Local development

Run the Python API from `backend` on port 8000 and the Vite frontend from `frontend` on port 5173. The Vite development server proxies `/api` requests to `http://127.0.0.1:8000`.
