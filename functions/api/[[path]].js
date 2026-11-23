// Pages Function proxy for the shared bookings Worker.
//
// Browsers call this same-origin endpoint at /api/* instead of the Worker's
// workers.dev URL. This avoids CORS and, importantly, avoids ISPs that block
// *.workers.dev (e.g. XL Axiata returning a block page with an invalid cert).
// Cloudflare's network fetches the Worker server-side, then relays the result.

const WORKER_ORIGIN = 'https://castasoft-bookings.castasoft.workers.dev';

export async function onRequest(context) {
  const incoming = context.request;
  const url = new URL(incoming.url);
  const path = (context.params.path || '').replace(/^\/+/, '');
  const target = WORKER_ORIGIN + '/' + path + url.search;

  const headers = new Headers(incoming.headers);
  // Let Cloudflare set the correct Host header for the Worker request.
  headers.delete('host');

  const init = {
    method: incoming.method,
    headers: headers,
    redirect: 'manual'
  };

  if (incoming.method !== 'GET' && incoming.method !== 'HEAD') {
    init.body = incoming.body;
    // duplex is required when streaming a request body in Workers/Pages.
    init.duplex = 'half';
  }

  try {
    const response = await fetch(target, init);
    const outHeaders = new Headers(response.headers);
    outHeaders.set('Cache-Control', 'no-store');
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: outHeaders
    });
  } catch (e) {
    return new Response(
      JSON.stringify({ ok: false, error: 'Upstream unavailable' }),
      { status: 502, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } }
    );
  }
}
