import { isIP } from "node:net";
import { lookup } from "node:dns/promises";

function isPrivateIpv4(address: string) {
  const parts = address.split(".").map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return true;
  return parts[0] === 10 ||
    parts[0] === 127 ||
    (parts[0] === 169 && parts[1] === 254) ||
    (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
    (parts[0] === 192 && parts[1] === 168) ||
    parts[0] === 0;
}

function isPrivateIpv6(address: string) {
  const normalized = address.toLowerCase();
  return normalized === "::1" || normalized === "::" || normalized.startsWith("fc") || normalized.startsWith("fd") || normalized.startsWith("fe8") || normalized.startsWith("fe9") || normalized.startsWith("fea") || normalized.startsWith("feb");
}

// Meta CDN (fbcdn) bağlantıları imzalıdır; "oe" parametresi bağlantının son
// geçerlilik zamanıdır (onaltılık Unix saniyesi). Süresi dolmuş bağlantıya istek atılmaz.
export function isExpiredSignedUrl(value: string, now = Date.now()) {
  try {
    const oe = new URL(value).searchParams.get("oe");
    if (!oe || !/^[0-9a-f]{6,10}$/i.test(oe)) return false;
    return parseInt(oe, 16) * 1000 <= now;
  } catch {
    return false;
  }
}

export function looksLikeImageUrl(value: string) {
  try {
    const parsed = new URL(value, "https://adseeq.com");
    const host = parsed.hostname.toLowerCase();
    if (host === "placehold.co" || host === "via.placeholder.com") return true;
    const lowerPath = parsed.pathname.toLowerCase();
    if (/\.(mp4|webm|mov|m4v|m3u8)$/i.test(lowerPath)) return false;
    return /\.(jpe?g|png|webp|gif|svg|avif)$/i.test(lowerPath);
  } catch {
    return false;
  }
}

export function isSafeMediaHostname(hostname: string) {
  const normalized = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!normalized || normalized === "localhost" || normalized.endsWith(".localhost" ) || normalized.endsWith(".local") || normalized.endsWith(".internal")) return false;
  const version = isIP(normalized);
  if (version === 4) return !isPrivateIpv4(normalized);
  if (version === 6) return !isPrivateIpv6(normalized);
  return true;
}

export async function assertPublicTarget(url: URL, allowHttp = false) {
  const protocolOk = url.protocol === "https:" || (allowHttp && url.protocol === "http:");
  if (!protocolOk || !isSafeMediaHostname(url.hostname)) throw new Error("UNSAFE_MEDIA_URL");
  const addresses = await lookup(url.hostname, { all: true, verbatim: true });
  if (!addresses.length || addresses.some(({ address, family }) => family === 4 ? isPrivateIpv4(address) : isPrivateIpv6(address))) {
    throw new Error("UNSAFE_MEDIA_URL");
  }
}

function hostReferer(hostname: string) {
  const host = hostname.toLowerCase();
  if (host.endsWith("fbcdn.net") || host.endsWith("facebook.com") || host.endsWith("cdninstagram.com")) {
    return "https://www.facebook.com/";
  }
  if (host.endsWith("tiktok.com") || host.endsWith("tiktokcdn.com") || host.endsWith("musical.ly")) {
    return "https://www.tiktok.com/";
  }
  return null;
}

export async function fetchMedia(
  urlValue: string,
  range: string | null,
  mode: "video" | "image" = "video",
  method: "GET" | "HEAD" = "GET"
) {
  let url = new URL(urlValue);
  for (let redirect = 0; redirect < 4; redirect += 1) {
    await assertPublicTarget(url);
    const ref = hostReferer(url.hostname);
    const response = await fetch(url, {
      method,
      headers: {
        ...(range ? { range } : {}),
        accept: mode === "image" ? "image/*,*/*;q=0.8" : "video/*,*/*;q=0.8",
        ...(ref ? { referer: ref } : {}),
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
      },
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(30_000)
    });
    if (response.status < 300 || response.status >= 400) return response;
    const location = response.headers.get("location");
    if (!location) return response;
    url = new URL(location, url);
  }
  throw new Error("TOO_MANY_REDIRECTS");
}
