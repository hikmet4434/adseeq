"use client";

import { MediaType } from "@prisma/client";
import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

type Creative = {
  id: string;
  type: MediaType | string;
  url: string;
  thumbnailUrl?: string | null;
};

function isLikelyImageUrl(value?: string | null) {
  if (!value) return false;
  try {
    const parsed = new URL(value, "https://adseeq.com");
    const host = parsed.hostname.toLowerCase();
    if (host === "placehold.co" || host === "via.placeholder.com") return true;
    const p = parsed.pathname.toLowerCase();
    if (/\.(mp4|webm|mov|m4v|m3u8)$/i.test(p)) return false;
    return /\.(jpe?g|png|webp|gif|svg|avif)$/i.test(p);
  } catch {
    return false;
  }
}

export function AdCreativeMedia({
  creative: initialCreative,
  className,
  adLibraryUrl,
  externalAdId,
  source,
  boardToken,
  autoLoad = false
}: {
  creative?: Creative | null;
  className?: string;
  adLibraryUrl?: string | null;
  externalAdId?: string | null;
  source?: string | null;
  boardToken?: string | null;
  autoLoad?: boolean;
}) {
  const t = useT();
  const [lang] = useLang();
  const [creative, setCreative] = useState(initialCreative);
  const [playing, setPlaying] = useState(Boolean(autoLoad));
  const [videoFailed, setVideoFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [useProxiedImage, setUseProxiedImage] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  useEffect(() => {
    setCreative(initialCreative);
    setPlaying(Boolean(autoLoad));
    setVideoFailed(false);
    setPosterFailed(false);
    setImageFailed(false);
    setUseProxiedImage(false);
    setRefreshError(null);
  }, [initialCreative?.id, initialCreative?.url, autoLoad]);

  const classes = className || "h-44 w-full rounded-2xl object-cover";
  if (!creative) {
    return (
      <div className={`${classes} grid place-items-center bg-slate-100 text-sm font-semibold text-slate-400`}>
        {t("ads.noCreative")}
      </div>
    );
  }

  const isVideoType = String(creative.type) === "VIDEO";
  const imageOnlyUrl = isVideoType && isLikelyImageUrl(creative.url);
  const boardQuery = boardToken ? `&board=${encodeURIComponent(boardToken)}` : "";
  const effectiveAdLibraryUrl =
    adLibraryUrl ||
    (externalAdId && !externalAdId.startsWith("demo_") && (!source || source === "META")
      ? `https://www.facebook.com/ads/library/?id=${encodeURIComponent(externalAdId)}`
      : null);

  const rawPoster = creative.thumbnailUrl || (imageOnlyUrl ? creative.url : null);
  const posterSrc = rawPoster
    ? rawPoster.startsWith("/")
      ? rawPoster
      : `/api/ads/media/${encodeURIComponent(creative.id)}?kind=poster${boardQuery}`
    : null;

  const videoSrc = creative.url.startsWith("/")
    ? creative.url
    : `/api/ads/media/${encodeURIComponent(creative.id)}${boardToken ? `?board=${encodeURIComponent(boardToken)}` : ""}`;

  async function refresh() {
    if (!creative || refreshing) return;
    setRefreshing(true);
    setRefreshError(null);
    try {
      const response = await fetch(`/api/ads/media/${encodeURIComponent(creative.id)}/refresh`, { method: "POST" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.data) {
        const code = String(data.error || "MEDIA_REFRESH_FAILED");
        if (code === "UPGRADE_REQUIRED") {
          setRefreshError(lang === "en" ? "Media refresh requires a paid plan." : "Medya yenileme ücretli plan gerektirir.");
        } else if (code === "API_CREDITS_EXCEEDED") {
          setRefreshError(lang === "en" ? "Monthly API credits exhausted." : "Aylık API krediniz doldu.");
        } else if (code === "APIFY_USAGE_LIMIT") {
          setRefreshError(
            lang === "en"
              ? "Live media provider credit limit reached (APIFY_USAGE_LIMIT)."
              : "Canlı medya sağlayıcısının aylık kredisi dolmuş (APIFY_USAGE_LIMIT)."
          );
        } else if (code === "APIFY_INVALID_TOKEN" || code === "APIFY_FORBIDDEN") {
          setRefreshError(
            lang === "en"
              ? `Live media provider API key rejected (${code}).`
              : `Canlı medya sağlayıcı API anahtarı geçersiz veya yetkisiz (${code}).`
          );
        } else if (code === "APIFY_ACTOR_NOT_FOUND" || code === "APIFY_ACTOR_INVALID") {
          setRefreshError(
            lang === "en"
              ? `Media scraper actor unavailable (${code}).`
              : `Medya tarama aktörü bulunamadı (${code}).`
          );
        } else if (code === "APIFY_NOT_CONFIGURED") {
          setRefreshError(
            lang === "en"
              ? "Live refresh provider not configured (APIFY_NOT_CONFIGURED)."
              : "Canlı medya yenileme servisi ayarlı değil (APIFY_NOT_CONFIGURED)."
          );
        } else if (code === "APIFY_TIMEOUT") {
          setRefreshError(
            lang === "en"
              ? "Media refresh timed out; please retry or watch on Meta (APIFY_TIMEOUT)."
              : "Medya yenileme zaman aşımına uğradı; tekrar deneyebilir veya Meta'da izleyebilirsiniz (APIFY_TIMEOUT)."
          );
        } else if (code === "MEDIA_NOT_REFRESHED" || code === "MEDIA_NOT_FOUND") {
          setRefreshError(
            lang === "en"
              ? `Ad creative was not returned fresh by Meta (${code}).`
              : `Reklam medyası Meta'da güncel bulunamadı (${code}).`
          );
        } else {
          setRefreshError(`${t("ads.videoRefreshFailed")} (${code})`);
        }
        return;
      }
      setCreative(data.data);
      setVideoFailed(false);
      setPosterFailed(false);
      setImageFailed(false);
      setUseProxiedImage(false);
    } catch {
      setRefreshError(t("ads.videoRefreshFailed"));
    } finally {
      setRefreshing(false);
    }
  }

  // Case 1: VIDEO creative whose stored URL is an image thumbnail — display cleanly as image preview + badge
  if (imageOnlyUrl) {
    const src = !imageFailed
      ? useProxiedImage
        ? `/api/ads/media/${encodeURIComponent(creative.id)}?kind=image${boardQuery}`
        : (creative.thumbnailUrl || creative.url)
      : null;

    if (src) {
      return (
        <div className={`${classes} relative overflow-hidden bg-slate-900`}>
          <img
            src={src}
            alt={t("meta.creative")}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
            onError={() => {
              if (!useProxiedImage && /^https?:/i.test(creative.url)) {
                setUseProxiedImage(true);
              } else {
                setImageFailed(true);
              }
            }}
          />
          <span className="absolute left-2.5 top-2.5 rounded-md bg-slate-950/80 px-2 py-0.5 text-[10px] font-black tracking-wider text-white">
            VIDEO PREVIEW
          </span>
          {effectiveAdLibraryUrl && (
            <a
              href={effectiveAdLibraryUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="absolute bottom-2.5 right-2.5 rounded-lg bg-slate-950/80 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-slate-900"
            >
              {t("ads.watchOnMeta")}
            </a>
          )}
        </div>
      );
    }
  }

  // Case 2: Playable VIDEO creative
  if (isVideoType && !imageOnlyUrl && !videoFailed) {
    if (!playing && !autoLoad) {
      return (
        <div className={`${classes} group relative overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950`}>
          {posterSrc && !posterFailed && (
            <img
              src={posterSrc}
              alt={t("meta.creative")}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              onError={() => setPosterFailed(true)}
            />
          )}
          <div className="absolute inset-0 bg-slate-950/25 transition-colors group-hover:bg-slate-950/35" />
          <span className="absolute left-2.5 top-2.5 rounded-md bg-slate-950/80 px-2 py-0.5 text-[10px] font-black tracking-wider text-white">
            VIDEO
          </span>
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={lang === "en" ? "Play video creative" : "Reklam videosunu oynat"}
            className="absolute inset-0 flex items-center justify-center focus:outline-none"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-slate-950 shadow-xl transition-transform group-hover:scale-110">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="ml-0.5">
                <path d="M8 5.5v13l11-6.5-11-6.5Z" />
              </svg>
            </span>
          </button>
        </div>
      );
    }

    return (
      <div className={`${classes} relative overflow-hidden bg-slate-900`}>
        <video
          key={`${creative.id}-${videoSrc}`}
          controls
          autoPlay={playing && !autoLoad}
          playsInline
          preload="metadata"
          poster={posterSrc && !posterFailed ? posterSrc : undefined}
          src={videoSrc}
          className="h-full w-full bg-slate-900 object-cover"
          onError={() => setVideoFailed(true)}
        >
          {t("ads.videoNotSupported")}
        </video>
      </div>
    );
  }

  // Case 3: Image / Carousel creative
  const rawImg = isVideoType ? (posterSrc && !posterFailed ? posterSrc : null) : creative.thumbnailUrl || creative.url;
  const imgSrc =
    !isVideoType && rawImg && !imageFailed
      ? useProxiedImage
        ? `/api/ads/media/${encodeURIComponent(creative.id)}?kind=image${boardQuery}`
        : rawImg
      : rawImg;

  if (!isVideoType && imgSrc && !imageFailed) {
    return (
      <img
        src={imgSrc}
        alt={t("meta.creative")}
        loading="lazy"
        className={classes}
        referrerPolicy="no-referrer"
        onError={() => {
          if (!useProxiedImage && /^https?:/i.test(rawImg || "")) {
            setUseProxiedImage(true);
          } else {
            setImageFailed(true);
          }
        }}
      />
    );
  }

  // Case 4: Expired / Broken fallback with Refresh + Watch on Meta
  return (
    <div className={`${classes} relative overflow-hidden bg-gradient-to-br from-slate-700 to-slate-900`}>
      {posterSrc && !posterFailed && (
        <img
          src={posterSrc}
          alt=""
          className="h-full w-full object-cover opacity-40"
          onError={() => setPosterFailed(true)}
        />
      )}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-3 text-center text-xs font-bold text-white">
        <span>{isVideoType ? t("ads.videoExpired") : t("ads.noCreative")}</span>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={refresh}
            disabled={refreshing}
            className="rounded-lg bg-white px-2.5 py-1 text-slate-900 disabled:opacity-60"
          >
            {refreshing ? t("ads.videoRefreshing") : isVideoType ? t("ads.videoRefreshButton") : t("ads.imageRefreshButton")}
          </button>
          {effectiveAdLibraryUrl && (
            <a href={effectiveAdLibraryUrl} target="_blank" rel="noreferrer noopener" className="rounded-lg bg-white/20 px-2.5 py-1">
              {t("ads.watchOnMeta")}
            </a>
          )}
        </div>
        {refreshError && <span className="max-w-xs text-[11px] font-semibold text-amber-200">{refreshError}</span>}
      </div>
    </div>
  );
}
