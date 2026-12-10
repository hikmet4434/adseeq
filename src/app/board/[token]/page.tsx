import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { AdCreativeMedia } from "@/components/ad-creative-media";

export default async function PublicSwipeBoardPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const folder = await prisma.savedFolder.findFirst({
    where: { shareToken: token, isPublic: true },
    include: {
      user: { select: { name: true } },
      savedAds: {
        orderBy: { createdAt: "desc" },
        include: {
          ad: {
            include: {
              brandPage: { select: { name: true, websiteDomain: true } },
              creatives: { take: 1 },
            },
          },
        },
      },
    },
  });

  if (!folder) notFound();

  return (
    <div className="min-h-screen bg-slate-50 px-6 py-10 text-slate-900">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: folder.color || "#4f46e5" }}
              />
              <span className="text-xs font-black uppercase tracking-wider text-indigo-700">
                AdSeeQ Shared Swipe Board
              </span>
            </div>
            <h1 className="mt-2 text-3xl font-black tracking-tight">{folder.name}</h1>
            <p className="mt-1 text-sm text-slate-500">
              Curated by {folder.user.name || "Creative Strategist"} · {folder.savedAds.length} creatives
            </p>
          </div>
          <Link
            href="/register"
            className="rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-black text-white hover:bg-slate-800"
          >
            Open AdSeeQ Free →
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {folder.savedAds.map((item) => (
            <Card key={item.id} className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="rounded bg-slate-100 px-2 py-0.5 font-black text-slate-700">
                  {item.ad.source} · {item.ad.mediaType}
                </span>
                <span className="font-bold text-emerald-700">{item.ad.daysRunning ?? 0}d live</span>
              </div>
              {item.ad.creatives[0] && (
                <AdCreativeMedia
                  creative={item.ad.creatives[0]}
                  adLibraryUrl={item.ad.productUrl}
                  externalAdId={item.ad.externalAdId}
                  source={item.ad.source}
                  boardToken={token}
                  className="h-48 w-full rounded-2xl object-cover"
                />
              )}
              <div className="text-xs font-black text-indigo-700">
                {item.ad.brandPage?.name || "Advertiser"}
              </div>
              {item.ad.headline && <h2 className="text-sm font-black text-slate-900">{item.ad.headline}</h2>}
              {item.ad.primaryText && (
                <p className="line-clamp-4 text-xs leading-relaxed text-slate-600">{item.ad.primaryText}</p>
              )}
              {item.note && (
                <div className="rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-900">
                  📝 {item.note}
                </div>
              )}
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
