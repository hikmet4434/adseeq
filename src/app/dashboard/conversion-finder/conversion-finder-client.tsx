"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { ConversionScanPanel } from "@/components/conversion-finder/scan-panel";
import { useLang } from "@/lib/use-lang";
import { COST_BAND_LABELS } from "@/lib/conversion-finder";

const EN_COST_LABELS: Record<string, string> = {
  DUSUK: "Low Est. CPA",
  ORTA: "Moderate CPA",
  YUKSEK: "High Est. CPA",
};

const TR_VERDICT_LABELS: Record<string, string> = {
  YUKSEK_ADAY: "Güçlü Kazanan Adayı",
  IZLE_TEST_ET: "İzle ve Test Et",
  DIKKATLI_YAKLAS: "Dikkatli Yaklaş",
};

const EN_VERDICT_LABELS: Record<string, string> = {
  YUKSEK_ADAY: "Strong Winner Signal",
  IZLE_TEST_ET: "Test & Monitor",
  DIKKATLI_YAKLAS: "Caution / Niche",
};

export function ConversionFinderClient({
  country,
  adCount,
  productCount,
  isPaid,
  items,
}: {
  country: string;
  adCount: number;
  productCount: number;
  isPaid: boolean;
  items: any[];
}) {
  const [lang] = useLang();
  const router = useRouter();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-700">
            🎯 {lang === "en" ? "Winning Offer Ranking Index" : "Kazanan Ürün & Dönüşüm Sıralaması"}
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight">
            {lang === "en" ? "Conversion Finder" : "Dönüşüm Bulucu (Conversion Finder)"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {lang === "en"
              ? "Ranks products by public longevity, variant expansion, active ad density, and estimated CPA efficiency band."
              : "Ürünleri açık yayın süresi, varyasyon genişlemesi, aktif reklam yoğunluğu ve tahmini CPA verimlilik bandına göre sıralar."}
          </p>
        </div>

        <select
          value={country}
          onChange={(e) => router.push(`/dashboard/conversion-finder?country=${e.target.value}`)}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-black"
        >
          {["TR", "US", "GB", "DE", "FR", "IT", "ES", "NL", "CA", "AU", "AE", "SA"].map((code) => (
            <option key={code} value={code}>
              {lang === "en" ? `Market: ${code}` : `Pazar: ${code}`}
            </option>
          ))}
        </select>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <div className="text-xs font-bold uppercase text-slate-400">
            {lang === "en" ? "Selected Market" : "Seçili Pazar"}
          </div>
          <div className="mt-1 text-2xl font-black">{country}</div>
        </Card>
        <Card>
          <div className="text-xs font-bold uppercase text-slate-400">
            {lang === "en" ? "Ads Evaluated" : "Değerlendirilen Reklam"}
          </div>
          <div className="mt-1 text-2xl font-black">{adCount.toLocaleString()}</div>
        </Card>
        <Card>
          <div className="text-xs font-bold uppercase text-slate-400">
            {lang === "en" ? "Ranked Products / Funnels" : "Sıralanan Ürün / Huni"}
          </div>
          <div className="mt-1 text-2xl font-black">{productCount.toLocaleString()}</div>
        </Card>
      </div>

      {/* Live Scan Panel */}
      <Card className="space-y-3">
        <h2 className="text-base font-black">
          {lang === "en" ? "Scan Fresh Live Ads Into Index" : "Endekse Canlı Yeni Reklam Tara"}
        </h2>
        <ConversionScanPanel initialCountry={country} />
      </Card>

      {/* Disclaimer */}
      <div className="rounded-2xl border border-slate-200 bg-slate-100/70 px-4 py-3 text-xs text-slate-600">
        {lang === "en"
          ? "Methodology note: Ad platforms do not publish exact merchant ROAS or CPA publicly. This index combines observed run duration, scaling repetition, active status, and market competition density."
          : "Metodoloji notu: Reklam platformları kesin dönüşüm maliyetini halka açık paylaşmaz; bu endeks yayın süresi, reklam tekrarı ve rekabet yoğunluğunu birleştirir."}
      </div>

      {!isPaid && (
        <Card className="border-amber-200 bg-amber-50/70">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-bold text-amber-900">
              {lang === "en"
                ? "Free plan previews masked domains below Rank #3. Upgrade to reveal all 100 ranked converting funnels."
                : "Ücretsiz planda ilk 3 sıra sonrası domainler maskelenir. Tüm 100 kazanan ürünü görmek için planı yükseltin."}
            </span>
            <Link href="/pricing" className="rounded-xl bg-slate-950 px-4 py-2 font-black text-white">
              {lang === "en" ? "Unlock Full Ranking →" : "Tüm Listeyi Aç →"}
            </Link>
          </div>
        </Card>
      )}

      {/* Ranked Table */}
      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[820px] text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 font-black uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">{lang === "en" ? "Brand / Product" : "Marka / Ürün"}</th>
              <th className="px-4 py-3">{lang === "en" ? "Signals" : "Sinyaller"}</th>
              <th className="px-4 py-3">{lang === "en" ? "Score" : "Skor"}</th>
              <th className="px-4 py-3">{lang === "en" ? "Est. CPA Band" : "CPA Bandı"}</th>
              <th className="px-4 py-3">{lang === "en" ? "Verdict" : "Karar"}</th>
              <th className="px-4 py-3 text-right">{lang === "en" ? "Inspect" : "İncele"}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                  {lang === "en"
                    ? "No ranked items yet for this market. Use Scan Live Market above."
                    : "Bu pazar için henüz sıralanmış ürün yok."}
                </td>
              </tr>
            ) : (
              items.map((row: any, idx: number) => {
                const rank = row.rank ?? idx + 1;
                const costCode = row.costBand as string;
                const verdictCode = row.verdict as string;
                const costLabel =
                  lang === "en"
                    ? EN_COST_LABELS[costCode] || costCode
                    : COST_BAND_LABELS[costCode as keyof typeof COST_BAND_LABELS] || costCode;
                const verdictLabel =
                  lang === "en"
                    ? EN_VERDICT_LABELS[verdictCode] || verdictCode
                    : TR_VERDICT_LABELS[verdictCode] || verdictCode;

                const title = row.productTitle || row.headline || row.brandName || row.domain || "Product";
                const domain = row.domain || row.websiteDomain || "";
                return (
                  <tr key={row.key || `${rank}-${idx}`} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-black text-slate-400">{rank}</td>
                    <td className="px-4 py-3">
                      <div className="font-black text-slate-900">{title}</div>
                      <div className="text-[11px] text-slate-500">
                        {row.brandName || "—"} {domain ? `· ${domain}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {row.adCount ?? row.activeAds ?? 1} ads · {row.maxDays ?? row.daysRunning ?? 0}d
                    </td>
                    <td className="px-4 py-3 font-black text-indigo-700">{row.score ?? 0}</td>
                    <td className="px-4 py-3 font-bold">{costLabel || "—"}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-lg bg-emerald-50 px-2 py-0.5 font-black text-emerald-700">
                        {verdictLabel || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {domain && !row.locked ? (
                        <Link
                          href={`/dashboard/xray?url=${encodeURIComponent(`https://${domain.replace(/^https?:\/\//, "")}`)}`}
                          className="font-black text-indigo-600 hover:underline"
                        >
                          X-Ray →
                        </Link>
                      ) : (
                        <span className="text-slate-400">🔒</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
