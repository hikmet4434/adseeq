"use client";

import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/use-lang";

export const ADSEEQ_YOUTUBE_ID = "XX2BdOddSsA";
const YT_ORIGIN = "https://www.youtube-nocookie.com";

type Chapter = {
  sn: number;
  zaman: string;
  tr: string;
  en: string;
};

const CHAPTERS: Chapter[] = [
  { sn: 0, zaman: "0:00", tr: "Giriş", en: "Introduction" },
  { sn: 8, zaman: "0:08", tr: "Ana Sayfa, Planlar ve Giriş", en: "Home, Pricing & Sign In" },
  { sn: 46, zaman: "0:46", tr: "Reklam Kütüphanesi Araması", en: "Meta Ad Library Search" },
  { sn: 78, zaman: "1:18", tr: "Kazanan Reklamlar ve Puanlama", en: "Winners & Scoring" },
  { sn: 105, zaman: "1:45", tr: "Mağazaları Keşfet ve Mağaza Detayı", en: "Explore Stores & Store Detail" },
  { sn: 130, zaman: "2:10", tr: "Mağaza Takibi ve Kaydedilenler", en: "Store Tracker & Saved Ads" },
  { sn: 152, zaman: "2:32", tr: "Magic AI ve Trendler", en: "Magic AI & Trends" },
  { sn: 187, zaman: "3:07", tr: "TikTok Shop ve Dönüşüm Bulucu", en: "TikTok Shop & Conversion Finder" },
  { sn: 216, zaman: "3:36", tr: "Marka Takibi ve Durmuş Markalar", en: "Brand Tracker & Stopped Advertisers" },
  { sn: 239, zaman: "3:59", tr: "Meta Hesabım ve Hesabım", en: "My Meta Account & Profile" },
  { sn: 264, zaman: "4:24", tr: "Yönetim Paneli", en: "Admin Panel" },
  { sn: 298, zaman: "4:58", tr: "Mobil Deneyim", en: "Mobile Experience" },
  { sn: 318, zaman: "5:18", tr: "Kapanış", en: "Closing" }
];

export function TourVideoSection() {
  const [lang] = useLang();
  const isEn = lang === "en";

  const [activeSn, setActiveSn] = useState<number | null>(null);
  const [embedStart, setEmbedStart] = useState<number | null>(null);
  const [embedVersion, setEmbedVersion] = useState(0);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const tvRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLOListElement | null>(null);

  const readyRef = useRef(false);
  const playingRef = useRef(false);
  const currentTimeRef = useRef(-1);
  const playerStateRef = useRef(-1);
  const clickSeqRef = useRef(0);
  const pendingTimerRef = useRef<number | null>(null);

  function sendCommand(payload: Record<string, unknown>) {
    try {
      iframeRef.current?.contentWindow?.postMessage(JSON.stringify(payload), YT_ORIGIN);
    } catch {
      // Ignore cross-origin transient failures before iframe finishes mounting
    }
  }

  function sendListening() {
    sendCommand({ event: "listening", id: 1, channel: "widget" });
  }

  function highlightByTime(sec: number) {
    let matched: number | null = null;
    for (const ch of CHAPTERS) {
      if (ch.sn <= sec) matched = ch.sn;
    }
    if (matched === null) return;
    setActiveSn(matched);
    const listEl = listRef.current;
    if (!listEl || listEl.scrollHeight <= listEl.clientHeight) return;
    const btn = listEl.querySelector<HTMLButtonElement>(`button[data-sn="${matched}"]`);
    if (!btn) return;
    const top = btn.offsetTop;
    const bottom = top + btn.offsetHeight;
    if (top < listEl.scrollTop || bottom > listEl.scrollTop + listEl.clientHeight) {
      listEl.scrollTop = Math.max(0, top - listEl.clientHeight / 3);
    }
  }

  function remountAt(sn: number) {
    readyRef.current = false;
    currentTimeRef.current = -1;
    playerStateRef.current = -1;
    setEmbedStart(sn);
    setEmbedVersion((v) => v + 1);
  }

  useEffect(() => {
    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts += 1;
      if (readyRef.current || attempts > 30) {
        window.clearInterval(timer);
        return;
      }
      sendListening();
    }, 1000);

    function onMessage(event: MessageEvent) {
      if (event.origin !== YT_ORIGIN || event.source !== iframeRef.current?.contentWindow) return;
      let data: { event?: string; info?: { playerState?: number; currentTime?: number } } | null = null;
      try {
        data = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
      } catch {
        return;
      }
      if (!data?.event) return;
      if (data.event === "onReady") readyRef.current = true;
      const info = data.info;
      if (!info) return;
      if (typeof info.playerState === "number") {
        playerStateRef.current = info.playerState;
        if (info.playerState === 1) playingRef.current = true;
      }
      if (typeof info.currentTime === "number") {
        readyRef.current = true;
        currentTimeRef.current = info.currentTime;
        if (playingRef.current) highlightByTime(Math.floor(info.currentTime));
      }
    }

    window.addEventListener("message", onMessage);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("message", onMessage);
      if (pendingTimerRef.current !== null) window.clearTimeout(pendingTimerRef.current);
    };
  }, [embedVersion]);

  function handleChapterClick(sn: number) {
    const seq = ++clickSeqRef.current;
    if (pendingTimerRef.current !== null) window.clearTimeout(pendingTimerRef.current);
    playingRef.current = true;
    highlightByTime(sn);
    tvRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });

    if (!readyRef.current) {
      remountAt(sn);
      return;
    }

    sendCommand({ event: "command", func: "seekTo", args: [sn, true] });
    sendCommand({ event: "command", func: "playVideo", args: [] });

    pendingTimerRef.current = window.setTimeout(() => {
      if (seq !== clickSeqRef.current) return;
      const cur = currentTimeRef.current;
      const st = playerStateRef.current;
      const ok = cur >= sn - 1 && cur < sn + 30 && (st === 1 || st === 3);
      if (!ok) remountAt(sn);
    }, 2000);
  }

  const iframeSrc =
    embedStart === null
      ? `${YT_ORIGIN}/embed/${ADSEEQ_YOUTUBE_ID}?rel=0&playsinline=1&enablejsapi=1`
      : `${YT_ORIGIN}/embed/${ADSEEQ_YOUTUBE_ID}?rel=0&playsinline=1&enablejsapi=1&autoplay=1&start=${embedStart}`;

  return (
    <section id="ozellik-turu" className="mx-auto max-w-7xl px-6 py-16" aria-labelledby="ozellik-turu-heading">
      <div className="mb-9 max-w-3xl">
        <div className="text-xs font-black uppercase tracking-[0.2em] text-violet-600">
          {isEn ? "Product tour" : "Özellik turu"}
        </div>
        <h2 id="ozellik-turu-heading" className="mt-2 text-3xl font-black tracking-tight text-slate-950 md:text-4xl">
          {isEn ? "All of AdSeeQ, in 5 minutes." : "AdSeeQ'nun tamamı, 5 dakikada."}
        </h2>
        <p className="mt-3 text-base leading-7 text-slate-600">
          {isEn
            ? "Explore every module from Meta Ad Library search and Shopify store tracking to Magic AI and admin controls. Pick any chapter to jump right in."
            : "Meta Reklam Kütüphanesi aramasından Shopify mağaza takibine, Magic AI analizinden yönetim araçlarına kadar tüm ekranları adım adım görün. Bir bölüm seçip doğrudan o konuya geçebilirsiniz."}
        </p>
      </div>

      <div className="otv" data-otv="" data-id={ADSEEQ_YOUTUBE_ID}>
        <div className="otv-tv" ref={tvRef}>
          <div className="otv-tv-ust">
            <span className="otv-rozet">{isEn ? "TOUR" : "TANITIM"}</span>
            <span>{isEn ? "AdSeeQ product tour · all features" : "AdSeeQ özellik turu · tüm özellikler"}</span>
          </div>
          <div className="otv-ekran">
            <iframe
              key={`${embedVersion}-${embedStart ?? "init"}`}
              ref={iframeRef}
              src={iframeSrc}
              title={isEn ? "AdSeeQ product tour video (YouTube)" : "AdSeeQ özellik turu videosu (YouTube)"}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              loading="lazy"
              onLoad={sendListening}
            />
          </div>
          <div className="otv-tv-alt">
            <span>
              {isEn
                ? "Plays on YouTube · Turkish narration"
                : "Video YouTube'da oynar · Türkçe anlatım"}
            </span>
            <a
              className="otv-yt"
              href={`https://youtu.be/${ADSEEQ_YOUTUBE_ID}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {isEn ? "Watch on YouTube" : "YouTube'da izle"} <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>

        <div className="otv-bolum">
          <h3 id="ozellik-turu-bolumler">
            {isEn ? "Chapters" : "Bölümler"}
            <small>{isEn ? "13 chapters · 5:26" : "13 bölüm · 5:26"}</small>
          </h3>
          <div className="otv-bolum-liste">
            <ol ref={listRef} aria-labelledby="ozellik-turu-bolumler">
              {CHAPTERS.map((ch) => (
                <li key={ch.sn}>
                  <button
                    type="button"
                    data-sn={ch.sn}
                    aria-current={activeSn === ch.sn ? "true" : undefined}
                    onClick={() => handleChapterClick(ch.sn)}
                  >
                    <span className="t">{ch.zaman}</span>
                    <span>{isEn ? ch.en : ch.tr}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
