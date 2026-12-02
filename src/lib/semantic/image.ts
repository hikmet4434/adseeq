// Görselleri embedding'e hazırlar: güvenli indirme (özel ağ adresleri yasak), en fazla 8 MB,
// uzun kenarı 1024 px'e küçültme (sharp varsa) ve data URI'ye çevirme.
import { assertPublicTarget, isExpiredSignedUrl } from "@/lib/media-proxy";
import { toDataUri } from "@/lib/semantic/embeddings";

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_SIDE = 1024;
// sharp yüklenemezse küçültmeden gönderilebilecek en büyük dosya.
const RAW_FALLBACK_BYTES = 1_500_000;

type SharpFn = (input: Buffer) => {
  rotate: () => ReturnType<SharpFn>;
  resize: (options: Record<string, unknown>) => ReturnType<SharpFn>;
  jpeg: (options: Record<string, unknown>) => ReturnType<SharpFn>;
  toBuffer: () => Promise<Buffer>;
};

let sharpLoader: Promise<SharpFn | null> | null = null;
function loadSharp() {
  if (!sharpLoader) {
    sharpLoader = import("sharp")
      .then((mod) => ((mod as unknown as { default?: SharpFn }).default || (mod as unknown as SharpFn)))
      .catch(() => null);
  }
  return sharpLoader;
}

function sniffMime(buffer: Buffer): string | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buffer.length >= 12 && buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  if (buffer.length >= 6 && buffer.subarray(0, 3).toString("ascii") === "GIF") return "image/gif";
  return null;
}

/** Ham görsel baytını küçültüp data URI'ye çevirir. Desteklenmeyen biçimde hata fırlatır. */
export async function imageBufferToDataUri(buffer: Buffer): Promise<string> {
  if (!buffer.length) throw new Error("IMAGE_EMPTY");
  if (buffer.length > MAX_IMAGE_BYTES) throw new Error("IMAGE_TOO_LARGE");
  const sharp = await loadSharp();
  if (sharp) {
    try {
      const out = await sharp(buffer)
        .rotate()
        .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 85 })
        .toBuffer();
      return toDataUri(out, "image/jpeg");
    } catch {
      throw new Error("IMAGE_UNREADABLE");
    }
  }
  const mime = sniffMime(buffer);
  if (!mime || mime === "image/gif") throw new Error("IMAGE_UNREADABLE");
  if (buffer.length > RAW_FALLBACK_BYTES) throw new Error("IMAGE_TOO_LARGE");
  return toDataUri(buffer, mime);
}

/** `data:image/...;base64,...` ya da yalın base64 metnini çözer. */
export function decodeBase64Image(value: string): Buffer {
  const trimmed = value.trim();
  const match = /^data:image\/[a-z0-9.+-]+;base64,(.*)$/is.exec(trimmed);
  const base64 = (match ? match[1] : trimmed).replace(/\s+/g, "");
  if (!base64 || !/^[A-Za-z0-9+/=_-]+$/.test(base64)) throw new Error("IMAGE_INVALID");
  // Base64 uzunluğu üzerinden boyut ön kontrolü (çözmeden önce bellek korunur).
  if ((base64.length * 3) / 4 > MAX_IMAGE_BYTES) throw new Error("IMAGE_TOO_LARGE");
  return Buffer.from(base64, "base64");
}

/** Herkese açık bir görsel adresini güvenli biçimde indirir. */
export async function fetchImageBuffer(urlValue: string): Promise<Buffer> {
  if (isExpiredSignedUrl(urlValue)) throw new Error("IMAGE_EXPIRED");
  let url = new URL(urlValue);
  for (let redirect = 0; redirect < 4; redirect += 1) {
    await assertPublicTarget(url);
    const response = await fetch(url, {
      headers: {
        accept: "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8",
        referer: "https://www.facebook.com/",
        "user-agent": "Mozilla/5.0 (compatible; AdSeeQMedia/1.0)"
      },
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(20_000)
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      await response.body?.cancel();
      if (!location) throw new Error("IMAGE_UNAVAILABLE");
      url = new URL(location, url);
      continue;
    }
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(response.status === 403 || response.status === 404 || response.status === 410 ? "IMAGE_EXPIRED" : "IMAGE_UNAVAILABLE");
    }
    const type = response.headers.get("content-type") || "";
    if (type && !type.startsWith("image/") && !type.startsWith("application/octet-stream")) {
      await response.body?.cancel();
      throw new Error("IMAGE_NOT_IMAGE");
    }
    const length = Number(response.headers.get("content-length") || 0);
    if (length > MAX_IMAGE_BYTES) {
      await response.body?.cancel();
      throw new Error("IMAGE_TOO_LARGE");
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length > MAX_IMAGE_BYTES) throw new Error("IMAGE_TOO_LARGE");
    return buffer;
  }
  throw new Error("IMAGE_UNAVAILABLE");
}

export async function imageUrlToDataUri(url: string) {
  return imageBufferToDataUri(await fetchImageBuffer(url));
}

const VOLATILE_PARAM = /^(oe|oh|_nc_.*|efg|ccb|expires|signature|sig|hmac|token|policy|key-pair-id|x-amz-.*|x-goog-.*|x-expires|x-signature)$/i;

/** İmzalı CDN adresinde imza/süre parametreleri değişse de aynı görsel aynı hash'i alsın. */
export function stableImageKey(urlValue: string) {
  try {
    const url = new URL(urlValue);
    const kept = [...url.searchParams.entries()].filter(([key]) => !VOLATILE_PARAM.test(key)).sort(([a], [b]) => a.localeCompare(b));
    const query = kept.length ? `?${new URLSearchParams(kept).toString()}` : "";
    return `${url.hostname}${url.pathname}${query}`;
  } catch {
    return urlValue;
  }
}
