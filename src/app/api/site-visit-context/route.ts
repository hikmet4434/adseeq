// Only the local product inspects its request. No account or credential enters the browser counter.
export const dynamic = 'force-dynamic';

export function GET(request: Request) {
  const headers = { 'Cache-Control': 'no-store', 'Cross-Origin-Resource-Policy': 'same-origin' };
  const cookieNames = (request.headers.get('cookie') || '').split(';').map(pair => pair.split('=', 1)[0].trim());
  const signedIn = cookieNames.some(name => name === (process.env.AUTH_COOKIE_NAME || 'wh_session'));
  const guest = request.headers.get('host') === 'adseeq.com' && request.headers.get('sec-fetch-site') === 'same-origin'
    && !request.headers.has('authorization') && !signedIn;
  return new Response(null, { status: guest ? 204 : 403, headers });
}
