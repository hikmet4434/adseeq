export const supportHeader = "x-adseeq-public-sesyaz";
export const supportSnippet = `<script>window.VoiceBotConfig = { position: 'bottom-right', offsetBottom: 20, offsetX: 20, appUrl: 'https://sesyaz.com/?embed=true&agent=f60064c6' };</script><script src="https://sesyaz.com/voice-bot.js" async></script>`;
export const permissionPolicy = 'camera=(), microphone=(self "https://sesyaz.com"), geolocation=(), payment=(self)';
export const landingCsp = "default-src 'self'; frame-src https://www.youtube-nocookie.com https://sesyaz.com/; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://sesyaz.com/voice-bot.js; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' blob: https:; connect-src 'self' https://ipwho.is https://ipapi.co https://sesyaz.com/config; font-src 'self' data:; upgrade-insecure-requests";

export function isGuestLanding(input: { host: string | null; pathname: string; method: string; signedIn: boolean; headers: Headers }) {
  const dest = input.headers.get("sec-fetch-dest");
  const accept = input.headers.get("accept");
  return input.host === "adseeq.com" && input.pathname === "/" && input.method === "GET" &&
    !input.signedIn && (!dest || dest === "document") && (!accept || accept.includes("text/html") || accept === "*/*") &&
    !["rsc", "next-router-state-tree", "next-router-prefetch", "next-router-segment-prefetch"].some(key => input.headers.has(key));
}
