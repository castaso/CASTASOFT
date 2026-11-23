// Pages Function proxy for the shared bookings Worker.
//
// Browsers call this same-origin endpoint at /api/* instead of the Worker's
// workers.dev URL. This avoids CORS and, importantly, avoids ISPs that block
// *.workers.dev (e.g. XL Axiata returning a block page with an invalid cert).
// Cloudflare's network fetches the Worker server-side, then relays the result.

const WORKER_ORIGIN = 'https://castasoft-bookings.castasoft.workers.dev';

export async function onRequest(context) {
  try {
    const incoming = context.request;
    const url = new URL(incoming.url);

    // Derive the upstream path from the URL itself. This is robust regardless
    // of whether the runtime exposes params.path as a string or an array.
    // This function is mounted at /api/* (file: functions/api/[[path]].js).
    const path = url.pathname.replace(/^\/api\/?/, '').replace(/^\/+/, '');
    const target = WORKER_ORIGIN + '/' + path + url.search;

    const headers = new Headers(incoming.headers);
    headers.delete('host');

    const init = {
      method: incoming.method,
      headers: headers,
      redirect: 'manual'
    };

    if (incoming.method !== 'GET' && incoming.method !== 'HEAD') {
      init.body = incoming.body;
      init.duplex = 'half';
    }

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
      JSON.stringify({ ok: false, error: 'Upstream unavailable', detail: String(e && e.message || e) }),
      { status: 502, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } }
    );
  }
}
