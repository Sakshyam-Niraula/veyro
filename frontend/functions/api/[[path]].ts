interface Env {
  VEYRO_BACKEND_URL: string;
}

export const onRequest: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.VEYRO_BACKEND_URL) {
    return new Response("VEYRO backend is not configured.", { status: 503 });
  }

  let backend: URL;
  try {
    backend = new URL(env.VEYRO_BACKEND_URL);
    if (backend.protocol !== "https:" && backend.hostname !== "localhost" && backend.hostname !== "127.0.0.1") {
      return new Response("Backend URL must use HTTPS.", { status: 500 });
    }
  } catch {
    return new Response("Invalid VEYRO_BACKEND_URL.", { status: 500 });
  }

  const incoming = new URL(request.url);
  const target = new URL(incoming.pathname + incoming.search, backend);
  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.set("x-forwarded-host", incoming.host);
  headers.set("x-forwarded-proto", incoming.protocol.slice(0, -1));

  const upstreamRequest = new Request(target.toString(), new Request(request, { headers }));
  let upstream: Response;
  try {
    upstream = await fetch(upstreamRequest);
  } catch {
    return new Response("VEYRO backend is temporarily unavailable.", {
      status: 502,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const responseHeaders = new Headers(upstream.headers);
  responseHeaders.set("Cache-Control", "no-store");
  responseHeaders.delete("server");
  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
};
