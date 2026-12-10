"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { useLang } from "@/lib/use-lang";
import type { StorefrontXrayReport } from "@/lib/storefront-xray";

export function XrayClient({
  initialUrl,
  quickStores,
}: {
  initialUrl: string;
  quickStores: Array<{ id: string; name: string; domain: string; platform: string }>;
}) {
  const [lang] = useLang();
  const router = useRouter();
  const [url, setUrl] = useState(initialUrl);
  const [saveToStoreTracker, setSaveToStoreTracker] = useState(true);
  const [saveToLanders, setSaveToLanders] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<StorefrontXrayReport | null>(null);
  const [meta, setMeta] = useState<{ savedStoreId: string | null; savedLanderId: string | null; trackerWarning: string | null } | null>(null);
  const [briefBusy, setBriefBusy] = useState(false);
  const autoScannedRef = useRef(false);

  async function runScan(targetUrl?: string) {
    const clean = (targetUrl ?? url).trim();
    if (!clean || loading) return;
    if (targetUrl) setUrl(clean);
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/xray", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: clean, saveToStoreTracker, saveToLanders }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(
          json.error === "UNSAFE_URL"
            ? lang === "en"
              ? "Please enter a valid public https:// storefront URL."
              : "Lütfen herkese açık geçerli bir https:// mağaza adresi girin."
            : lang === "en"
            ? "Could not scan this storefront (blocked or unreachable)."
            : "Bu mağaza taranamadı (erişim engelli veya ulaşılamıyor)."
        );
        return;
      }
      const reportData = (json.data?.report ?? json.data) as StorefrontXrayReport | undefined;
      if (reportData?.domain) {
        setReport(reportData);
        setMeta({
          savedStoreId: json.savedStoreId ?? json.data?.savedStoreId ?? null,
          savedLanderId: json.savedLanderId ?? json.data?.savedLanderId ?? null,
          trackerWarning: json.trackerWarning ?? json.data?.trackerWarning ?? null,
        });
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!initialUrl || autoScannedRef.current) return;
    autoScannedRef.current = true;
    void runScan(initialUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUrl]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    form.dataset.lastScan = url;
    await runScan();
  }

  async function generateBriefFromXray() {
    if (!report || briefBusy) return;
    setBriefBusy(true);
    try {
      const res = await fetch("/api/briefs/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: `${report.title?.split("|")[0]?.trim() || report.domain} — X-Ray Brief`,
          brandName: report.domain,
          productUrl: report.url,
          headline: report.pageSummary.headings[0] || report.title || undefined,
          primaryText: [report.pageSummary.excerpt, report.pageSummary.offers.join(" · ")].filter(Boolean).join("\n"),
          format: "UGC_VIDEO",
          language: lang,
        }),
      });
      const json = await res.json();
      if (res.ok && json.data?.id) {
        router.push(`/dashboard/briefs?highlight=${json.data.id}`);
      }
    } finally {
      setBriefBusy(false);
    }
  }

  const maxBucket = report?.pricingLadder
    ? Math.max(1, ...report.pricingLadder.buckets.map((b) => b.count))
    : 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-700">
          🩻 {lang === "en" ? "Live Storefront Inspector" : "Canlı Mağaza Röntgeni"}
        </span>
        <h1 className="mt-2 text-3xl font-black tracking-tight">
          {lang === "en" ? "Storefront X-Ray" : "Mağaza X-Ray (Canlı Tarama)"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {lang === "en"
            ? "Detect Shopify themes, 25+ conversion apps, tracking pixels, full pricing ladders, contacts and live offer hooks for any public URL."
            : "Herhangi bir mağaza URL'si için platform, Shopify tema, 25+ uygulama, reklam pikselleri, fiyat merdiveni ve teklif yapısını anında çıkarın."}
        </p>
      </div>

      {/* Scanner Form */}
      <Card className="space-y-4">
        <form onSubmit={onSubmit} className="grid gap-3 md:grid-cols-[1fr_auto]">
          <input
            type="text"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://gymshark.com or allbirds.com"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:bg-white"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-slate-950 px-6 py-3 text-sm font-black text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {loading
              ? lang === "en"
                ? "Scanning Live Store..."
                : "Mağaza Taranıyor..."
              : lang === "en"
              ? "Run Live X-Ray"
              : "Canlı X-Ray Başlat"}
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap gap-4 font-bold text-slate-600">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={saveToStoreTracker}
                onChange={(e) => setSaveToStoreTracker(e.target.checked)}
              />
              {lang === "en" ? "Save store to Sales Tracker" : "Mağazayı Satış Takibine kaydet"}
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={saveToLanders}
                onChange={(e) => setSaveToLanders(e.target.checked)}
              />
              {lang === "en" ? "Capture page in Landers Library" : "Sayfayı Landers kütüphanesine ekle"}
            </label>
          </div>

          {quickStores.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-bold text-slate-400">{lang === "en" ? "Quick test:" : "Hızlı tara:"}</span>
              {quickStores.slice(0, 4).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => runScan(`https://${s.domain}`)}
                  className="rounded-full bg-slate-100 px-2.5 py-1 font-bold text-slate-700 hover:bg-slate-200"
                >
                  {s.domain}
                </button>
              ))}
            </div>
          )}
        </div>

        {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
      </Card>

      {/* Report Results */}
      {report && (
        <div className="space-y-6">
          {/* Identity Banner */}
          <Card className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-black">
                <span className="rounded-lg bg-slate-950 px-2.5 py-1 text-white">{report.platform}</span>
                {report.shopifyTheme && (
                  <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-emerald-700">
                    Theme: {report.shopifyTheme}
                  </span>
                )}
                <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-indigo-700">
                  {report.apps.length} Apps · {report.pixels.length} Pixels
                </span>
              </div>
              <h2 className="mt-2 text-2xl font-black">{report.title || report.domain}</h2>
              <p className="text-xs text-slate-500">
                {report.url} · Scanned {new Date(report.scannedAt).toLocaleTimeString()}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {meta?.savedStoreId && (
                <Link
                  href={`/dashboard/stores/${meta.savedStoreId}`}
                  className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-black text-emerald-700"
                >
                  ✓ Store Saved →
                </Link>
              )}
              <Link
                href={`/dashboard/magic-ai?tab=voc&url=${encodeURIComponent(report.url)}`}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-black text-slate-700 hover:bg-slate-50"
              >
                🔍 {lang === "en" ? "Mine VOC Reviews" : "VOC Çıkar"}
              </Link>
              <button
                type="button"
                disabled={briefBusy}
                onClick={generateBriefFromXray}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-black text-white hover:bg-indigo-700"
              >
                {briefBusy ? "..." : lang === "en" ? "🎬 Create Ad Brief" : "🎬 Reklam Brifingi Üret"}
              </button>
            </div>
          </Card>

          {/* Stack & Pricing Grid */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Apps & Pixels */}
            <Card className="space-y-4">
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-slate-400">
                  {lang === "en" ? "Detected Tracking Pixels" : "Tespit Edilen Reklam Pikselleri"}
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {report.pixels.length === 0 ? (
                    <span className="text-xs text-slate-400">
                      {lang === "en" ? "No standard client pixels found in initial HTML." : "HTML'de standart piksel bulunamadı."}
                    </span>
                  ) : (
                    report.pixels.map((px) => (
                      <span key={px} className="rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-black text-indigo-700">
                        {px}
                      </span>
                    ))
                  )}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h3 className="text-sm font-black uppercase tracking-wider text-slate-400">
                  {lang === "en" ? "Installed Conversion & Martech Stack" : "Yüklü E-Ticaret & Pazarlama Uygulamaları"}
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {report.apps.length === 0 ? (
                    <span className="text-xs text-slate-400">
                      {lang === "en" ? "No known Shopify/martech script signatures detected." : "Bilinen uygulama imzası tespit edilmedi."}
                    </span>
                  ) : (
                    report.apps.map((app) => (
                      <span key={app.name} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold">
                        {app.name}{" "}
                        <span className="text-[10px] text-slate-400">({app.category})</span>
                      </span>
                    ))
                  )}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 text-xs">
                <h3 className="font-black uppercase tracking-wider text-slate-400">
                  {lang === "en" ? "Contacts & Social Links" : "İletişim & Sosyal Hesaplar"}
                </h3>
                <div className="mt-2 space-y-1 text-slate-600">
                  {report.contacts.emails.length > 0 && <div>📧 {report.contacts.emails.join(", ")}</div>}
                  {report.contacts.phones.length > 0 && <div>📞 {report.contacts.phones.join(", ")}</div>}
                  {report.contacts.socials.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {report.contacts.socials.slice(0, 6).map((s) => (
                        <a key={s} href={s} target="_blank" rel="noreferrer" className="rounded bg-slate-100 px-2 py-0.5 font-bold text-indigo-600">
                          {new URL(s).hostname.replace("www.", "")} ↗
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Card>

            {/* Pricing Ladder + SVG Bucket Distribution */}
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black uppercase tracking-wider text-slate-400">
                  {lang === "en" ? "Catalog Pricing Ladder" : "Katalog Fiyat Dağılımı"}
                </h3>
                {report.pricingLadder && (
                  <span className="rounded bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-700">
                    {report.pricingLadder.productCount} SKUs ({report.pricingLadder.currency})
                  </span>
                )}
              </div>

              {!report.pricingLadder ? (
                <div className="rounded-2xl bg-slate-50 p-6 text-center text-xs text-slate-500">
                  {lang === "en"
                    ? "Public /products.json endpoint was not exposed or contained zero products."
                    : "Mağaza herkese açık /products.json uç noktasını sunmuyor."}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-4 gap-2 text-center text-xs">
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Min</div>
                      <div className="mt-0.5 font-black">{report.pricingLadder.minPrice ?? "—"}</div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Median</div>
                      <div className="mt-0.5 font-black">{report.pricingLadder.medianPrice ?? "—"}</div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Avg</div>
                      <div className="mt-0.5 font-black">{report.pricingLadder.avgPrice ?? "—"}</div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Max</div>
                      <div className="mt-0.5 font-black">{report.pricingLadder.maxPrice ?? "—"}</div>
                    </div>
                  </div>

                  {/* Pure SVG Histogram */}
                  <div className="pt-2">
                    <svg viewBox="0 0 420 120" className="w-full">
                      {report.pricingLadder.buckets.map((bucket, idx) => {
                        const colW = 420 / Math.max(1, report.pricingLadder!.buckets.length);
                        const barH = Math.round((bucket.count / maxBucket) * 76);
                        const x = idx * colW + 12;
                        const y = 88 - barH;
                        return (
                          <g key={bucket.label}>
                            <rect x={x} y={y} width={Math.max(18, colW - 24)} height={Math.max(4, barH)} rx="6" fill="#4f46e5" />
                            <text x={x + (colW - 24) / 2} y={Math.max(12, y - 5)} textAnchor="middle" className="fill-slate-700 text-[10px] font-bold">
                              {bucket.count}
                            </text>
                            <text x={x + (colW - 24) / 2} y={108} textAnchor="middle" className="fill-slate-400 text-[9px] font-bold">
                              {bucket.label}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </>
              )}
            </Card>
          </div>

          {/* Sample Catalog & Landing Copy Summary */}
          {report.pricingLadder && report.pricingLadder.sampleProducts.length > 0 && (
            <Card>
              <h3 className="text-sm font-black uppercase tracking-wider text-slate-400">
                {lang === "en" ? "Sample Live Catalog Products" : "Canlı Katalog Ürün Örnekleri"}
              </h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {report.pricingLadder.sampleProducts.slice(0, 8).map((p) => (
                  <a
                    key={p.handle}
                    href={p.productUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-2xl border border-slate-200 p-3 text-xs transition hover:border-indigo-400"
                  >
                    {p.imageUrl && (
                      <img src={p.imageUrl} alt={p.title} className="h-32 w-full rounded-xl bg-slate-100 object-cover" />
                    )}
                    <div className="mt-2 line-clamp-2 font-black text-slate-900">{p.title}</div>
                    <div className="mt-1 font-bold text-indigo-700">
                      {p.price} {report.pricingLadder?.currency}
                      {p.compareAtPrice && p.compareAtPrice > p.price && (
                        <span className="ml-1.5 text-slate-400 line-through">{p.compareAtPrice}</span>
                      )}
                    </div>
                  </a>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
