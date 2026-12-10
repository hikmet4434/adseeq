import { createReadStream, promises as fs } from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { fetchMedia, isExpiredSignedUrl } from "@/lib/media-proxy";

export type CachedMediaKind = "video" | "poster";

export type CachedMediaEntry = {
  filePath: string;
  size: number;
  contentType: string;
};

const SAFE_ID = /^[a-zA-Z0-9_-]{4,64}$/;
const MAX_VIDEO_BYTES = 25 * 1024 * 1024;
const MAX_POSTER_BYTES = 3 * 1024 * 1024;
const MAX_CACHE_BYTES = 400 * 1024 * 1024;
const DEFAULT_CACHE_DIR = "/tmp/adseeq-media-cache";

const inFlight = new Set<string>();

function cacheDir() {
  return process.env.MEDIA_CACHE_DIR?.trim() || DEFAULT_CACHE_DIR;
}

function mediaPaths(creativeId: string, kind: CachedMediaKind) {
  if (!SAFE_ID.test(creativeId)) return null;
  const dir = cacheDir();
  return {
    dir,
    binPath: path.join(dir, `${creativeId}.${kind}.bin`),
    metaPath: path.join(dir, `${creativeId}.${kind}.json`),
  };
}

export async function readCachedMedia(
  creativeId: string,
  kind: CachedMediaKind
): Promise<CachedMediaEntry | null> {
  const paths = mediaPaths(creativeId, kind);
  if (!paths) return null;
  try {
    const [stat, rawMeta] = await Promise.all([
      fs.stat(/*turbopackIgnore: true*/ paths.binPath),
      fs.readFile(/*turbopackIgnore: true*/ paths.metaPath, "utf8"),
    ]);
    if (!stat.isFile() || stat.size <= 0) return null;
    const parsed = JSON.parse(rawMeta) as { contentType?: unknown };
    const defaultType = kind === "video" ? "video/mp4" : "image/jpeg";
    const contentType =
      typeof parsed?.contentType === "string" && parsed.contentType.trim()
        ? parsed.contentType.trim()
        : defaultType;
    return { filePath: paths.binPath, size: stat.size, contentType };
  } catch {
    return null;
  }
}

function parseRange(rangeHeader: string, totalSize: number): { start: number; end: number } | "invalid" {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
  if (!match) return "invalid";
  const [, rawStart, rawEnd] = match;
  if (!rawStart && !rawEnd) return "invalid";

  if (!rawStart && rawEnd) {
    const suffixLength = Number(rawEnd);
    if (!Number.isFinite(suffixLength) || suffixLength <= 0) return "invalid";
    const start = Math.max(0, totalSize - suffixLength);
    return { start, end: totalSize - 1 };
  }

  const start = Number(rawStart);
  const end = rawEnd ? Math.min(totalSize - 1, Number(rawEnd)) : totalSize - 1;
  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 0 ||
    start >= totalSize ||
    end < start
  ) {
    return "invalid";
  }
  return { start, end };
}

export function buildCachedMediaResponse(
  cached: CachedMediaEntry,
  rangeHeader: string | null,
  method: "GET" | "HEAD"
): Response {
  const baseHeaders = {
    "content-type": cached.contentType,
    "accept-ranges": "bytes",
    "cache-control": "private, max-age=86400",
    "content-disposition": "inline",
    "x-content-type-options": "nosniff",
    "x-media-cache": "HIT",
  };

  if (rangeHeader) {
    const parsed = parseRange(rangeHeader, cached.size);
    if (parsed === "invalid") {
      return new Response(null, {
        status: 416,
        headers: {
          ...baseHeaders,
          "content-range": `bytes */${cached.size}`,
        },
      });
    }
    const chunkSize = parsed.end - parsed.start + 1;
    const body =
      method === "HEAD"
        ? null
        : (Readable.toWeb(
            createReadStream(cached.filePath, { start: parsed.start, end: parsed.end })
          ) as unknown as ReadableStream<Uint8Array>);
    return new Response(body, {
      status: 206,
      headers: {
        ...baseHeaders,
        "content-length": String(chunkSize),
        "content-range": `bytes ${parsed.start}-${parsed.end}/${cached.size}`,
      },
    });
  }

  const body =
    method === "HEAD"
      ? null
      : (Readable.toWeb(createReadStream(cached.filePath)) as unknown as ReadableStream<Uint8Array>);

  return new Response(body, {
    status: 200,
    headers: {
      ...baseHeaders,
      "content-length": String(cached.size),
    },
  });
}

async function pruneCacheIfNeeded(dir: string) {
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    const bins: Array<{ binPath: string; metaPath: string; size: number; mtimeMs: number }> = [];
    let totalBytes = 0;

    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith(".bin")) continue;
      const binPath = path.join(dir, entry.name);
      const st = await fs.stat(binPath).catch(() => null);
      if (!st) continue;
      totalBytes += st.size;
      bins.push({
        binPath,
        metaPath: binPath.replace(/\.bin$/, ".json"),
        size: st.size,
        mtimeMs: st.mtimeMs,
      });
    }

    if (totalBytes <= MAX_CACHE_BYTES) return;
    bins.sort((a, b) => a.mtimeMs - b.mtimeMs);
    for (const item of bins) {
      if (totalBytes <= MAX_CACHE_BYTES * 0.85) break;
      await fs.unlink(item.binPath).catch(() => undefined);
      await fs.unlink(item.metaPath).catch(() => undefined);
      totalBytes -= item.size;
    }
  } catch {
    // Best-effort LRU pruning only.
  }
}

export async function cacheMediaFromUrl(
  creativeId: string,
  kind: CachedMediaKind,
  url: string
): Promise<boolean> {
  if (!url || url.startsWith("/") || isExpiredSignedUrl(url)) return false;
  const paths = mediaPaths(creativeId, kind);
  if (!paths) return false;

  const lockKey = `${creativeId}:${kind}`;
  if (inFlight.has(lockKey)) return false;
  inFlight.add(lockKey);

  const tmpPath = `${paths.binPath}.tmp.${process.pid}.${Date.now()}`;
  try {
    const existing = await readCachedMedia(creativeId, kind);
    if (existing) return true;

    const maxBytes = kind === "video" ? MAX_VIDEO_BYTES : MAX_POSTER_BYTES;
    const upstream = await fetchMedia(url, null, kind === "video" ? "video" : "image", "GET");
    if (!upstream.ok) {
      await upstream.body?.cancel();
      return false;
    }

    const contentType = (upstream.headers.get("content-type") || "").toLowerCase();
    if (contentType.startsWith("text/html")) {
      await upstream.body?.cancel();
      return false;
    }
    if (kind === "video" && contentType.startsWith("image/")) {
      await upstream.body?.cancel();
      return false;
    }
    const contentLength = Number(upstream.headers.get("content-length") || 0);
    if (contentLength > maxBytes) {
      await upstream.body?.cancel();
      return false;
    }
    if (!upstream.body) return false;

    await fs.mkdir(paths.dir, { recursive: true });
    const reader = upstream.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return false;
      }
      chunks.push(value);
    }

    if (total <= 0) return false;

    await fs.writeFile(tmpPath, Buffer.concat(chunks));
    await fs.rename(tmpPath, paths.binPath);
    await fs.writeFile(
      paths.metaPath,
      JSON.stringify({
        contentType: contentType || (kind === "video" ? "video/mp4" : "image/jpeg"),
        cachedAt: new Date().toISOString(),
      }),
      "utf8"
    );
    void pruneCacheIfNeeded(paths.dir);
    return true;
  } catch {
    await fs.unlink(tmpPath).catch(() => undefined);
    return false;
  } finally {
    inFlight.delete(lockKey);
  }
}

export function scheduleMediaCacheWarmup(
  items: Array<{ id: string; type: string; url: string; thumbnailUrl?: string | null }>
): void {
  const candidates = items
    .filter((item) => Boolean(item.id) && Boolean(item.url) && !item.url.startsWith("/"))
    .slice(0, 12);
  if (!candidates.length) return;

  const jobs: Array<() => Promise<void>> = [];
  for (const item of candidates) {
    if (item.thumbnailUrl && !item.thumbnailUrl.startsWith("/")) {
      jobs.push(async () => {
        await cacheMediaFromUrl(item.id, "poster", item.thumbnailUrl!);
      });
    }
    if (item.type === "VIDEO") {
      jobs.push(async () => {
        await cacheMediaFromUrl(item.id, "video", item.url);
      });
    } else {
      jobs.push(async () => {
        await cacheMediaFromUrl(item.id, "poster", item.url);
      });
    }
  }

  let cursor = 0;
  async function worker() {
    while (cursor < jobs.length) {
      const idx = cursor;
      cursor += 1;
      await jobs[idx]?.().catch(() => undefined);
    }
  }

  void Promise.all([worker(), worker()]).catch(() => undefined);
}
