import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth/current-user";
import { prisma } from "@/lib/db";
import { buildCachedMediaResponse, cacheMediaFromUrl, readCachedMedia } from "@/lib/media-cache";
import { fetchMedia, isExpiredSignedUrl, looksLikeImageUrl } from "@/lib/media-proxy";
import { hizSiniriAsimi } from "@/lib/rate-limit";

async function authorizeMediaRequest(request: Request, adId: string) {
  const user = await currentUser();
  if (user) return true;
  const boardToken = new URL(request.url).searchParams.get("board")?.trim();
  if (!boardToken) return false;
  const shared = await prisma.savedFolder.findFirst({
    where: {
      shareToken: boardToken,
      isPublic: true,
      savedAds: { some: { adId } }
    },
    select: { id: true }
  });
  return Boolean(shared);
}

async function handleMediaRequest(
  request: Request,
  context: { params: Promise<{ creativeId: string }> },
  method: "GET" | "HEAD"
) {
  const limited = hizSiniriAsimi(request, "medya");
  if (limited) return limited;

  const { creativeId } = await context.params;
  const creative = await prisma.adCreative.findUnique({
    where: { id: creativeId },
    select: { url: true, thumbnailUrl: true, type: true, adId: true }
  });
  if (!creative) return NextResponse.json({ error: "MEDIA_NOT_FOUND" }, { status: 404 });

  const allowed = await authorizeMediaRequest(request, creative.adId);
  if (!allowed) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const kind = new URL(request.url).searchParams.get("kind");

  // Poster / Thumbnail / Image proxy branch
  if (kind === "poster" || kind === "image") {
    const targetUrl = creative.thumbnailUrl || (creative.type !== "VIDEO" ? creative.url : null);
    if (!targetUrl) return NextResponse.json({ error: "MEDIA_NOT_FOUND" }, { status: 404 });
    if (targetUrl.startsWith("/")) {
      return NextResponse.redirect(new URL(targetUrl, request.url));
    }
    const cached = await readCachedMedia(creativeId, "poster");
    if (cached) {
      return buildCachedMediaResponse(cached, request.headers.get("range"), method);
    }
    if (isExpiredSignedUrl(targetUrl)) {
      return NextResponse.json({ error: "MEDIA_EXPIRED" }, { status: 410 });
    }
    try {
      const upstream = await fetchMedia(targetUrl, null, "image", method);
      if (!upstream.ok) {
        await upstream.body?.cancel();
        const expired = upstream.status === 403 || upstream.status === 404 || upstream.status === 410;
        return NextResponse.json({ error: expired ? "MEDIA_EXPIRED" : "MEDIA_UNAVAILABLE" }, { status: expired ? 410 : 502 });
      }
      if (method === "GET") {
        void cacheMediaFromUrl(creativeId, "poster", targetUrl);
      }
      const headers = new Headers({
        "content-type": upstream.headers.get("content-type") || "image/jpeg",
        "cache-control": "private, max-age=600",
        "content-disposition": "inline",
        "x-content-type-options": "nosniff"
      });
      const len = upstream.headers.get("content-length");
      if (len) headers.set("content-length", len);
      return new Response(method === "HEAD" ? null : upstream.body, { status: upstream.status, headers });
    } catch {
      return NextResponse.json({ error: "MEDIA_UNAVAILABLE" }, { status: 502 });
    }
  }

  // Video streaming branch
  if (creative.type !== "VIDEO") return NextResponse.json({ error: "MEDIA_NOT_FOUND" }, { status: 404 });
  if (creative.url.startsWith("/")) {
    return NextResponse.redirect(new URL(creative.url, request.url));
  }
  const cached = await readCachedMedia(creativeId, "video");
  if (cached) {
    return buildCachedMediaResponse(cached, request.headers.get("range"), method);
  }
  if (looksLikeImageUrl(creative.url)) {
    return NextResponse.json({ error: "NOT_A_VIDEO" }, { status: 422 });
  }
  if (isExpiredSignedUrl(creative.url)) {
    return NextResponse.json({ error: "MEDIA_EXPIRED" }, { status: 410 });
  }

  try {
    const upstream = await fetchMedia(creative.url, request.headers.get("range"), "video", method);
    if (!upstream.ok && upstream.status !== 206) {
      await upstream.body?.cancel();
      const expired = upstream.status === 403 || upstream.status === 404 || upstream.status === 410;
      return NextResponse.json({ error: expired ? "MEDIA_EXPIRED" : "MEDIA_UNAVAILABLE" }, { status: expired ? 410 : 502 });
    }

    const contentType = (upstream.headers.get("content-type") || "").toLowerCase();
    if (contentType.startsWith("image/") || contentType.startsWith("text/html")) {
      await upstream.body?.cancel();
      return NextResponse.json({ error: "NOT_A_VIDEO" }, { status: 422 });
    }

    if (method === "GET") {
      void cacheMediaFromUrl(creativeId, "video", creative.url);
    }

    const headers = new Headers({
      "content-type": upstream.headers.get("content-type") || "video/mp4",
      "accept-ranges": upstream.headers.get("accept-ranges") || "bytes",
      "cache-control": "private, max-age=300",
      "content-disposition": "inline",
      "x-content-type-options": "nosniff"
    });
    for (const name of ["content-length", "content-range"]) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new Response(method === "HEAD" ? null : upstream.body, { status: upstream.status, headers });
  } catch {
    return NextResponse.json({ error: "MEDIA_UNAVAILABLE" }, { status: 502 });
  }
}

export async function GET(request: Request, context: { params: Promise<{ creativeId: string }> }) {
  return handleMediaRequest(request, context, "GET");
}

export async function HEAD(request: Request, context: { params: Promise<{ creativeId: string }> }) {
  return handleMediaRequest(request, context, "HEAD");
}
