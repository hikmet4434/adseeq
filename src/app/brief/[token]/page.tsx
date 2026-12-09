import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { Card } from "@/components/ui/card";
import type { CopyAngle, HookVariation, StoryboardScene } from "@/lib/creative-brief";

export default async function PublicBriefPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const brief = await prisma.creativeBrief.findFirst({
    where: { shareToken: token, isPublic: true },
    include: { user: { select: { name: true } } },
  });

  if (!brief) notFound();

  const hooks = Array.isArray(brief.hookVariations) ? (brief.hookVariations as HookVariation[]) : [];
  const storyboard = Array.isArray(brief.storyboard) ? (brief.storyboard as StoryboardScene[]) : [];
  const copyAngles = Array.isArray(brief.copyAngles) ? (brief.copyAngles as CopyAngle[]) : [];
  const checklist: string[] = Array.isArray((brief.vocInsights as any)?.castingChecklist)
    ? (brief.vocInsights as any).castingChecklist
    : [];

  return (
    <div className="min-h-screen bg-slate-50 px-6 py-10 text-slate-900">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-black">
              <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-indigo-700">AdSeeQ Production Brief</span>
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700">{brief.format}</span>
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700">
                {brief.targetMarket || "US"} · {brief.language.toUpperCase()}
              </span>
            </div>
            <h1 className="mt-2 text-3xl font-black tracking-tight">{brief.title}</h1>
            <p className="mt-1 text-sm text-slate-500">
              {brief.brandName || "Brand"} · Prepared by {brief.user.name || "Strategist"}
            </p>
            {brief.objective && <p className="mt-2 text-sm text-slate-700">{brief.objective}</p>}
          </div>
          <Link
            href="/register"
            className="rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-black text-white hover:bg-slate-800"
          >
            Built with AdSeeQ →
          </Link>
        </div>

        <Card>
          <h2 className="text-sm font-black uppercase tracking-wider text-slate-400">
            5 Hook Variations (First 3 Seconds)
          </h2>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {hooks.map((h, i) => (
              <div key={i} className="rounded-2xl bg-slate-50 p-3.5 text-sm">
                <div className="text-xs font-black uppercase text-indigo-700">
                  Hook #{i + 1} · {h.type}
                </div>
                <p className="mt-1 font-semibold text-slate-900">{h.text}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="overflow-x-auto">
          <h2 className="text-sm font-black uppercase tracking-wider text-slate-400">
            Shot-by-Shot Storyboard
          </h2>
          <table className="mt-3 w-full min-w-[600px] text-left text-sm">
            <thead className="border-b border-slate-200 text-xs font-black uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-4">Time</th>
                <th className="py-2 pr-4">Scene</th>
                <th className="py-2 pr-4">Visual Direction</th>
                <th className="py-2">Voiceover / On-Screen Text</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {storyboard.map((s, i) => (
                <tr key={i}>
                  <td className="py-3 pr-4 font-black text-indigo-700">{s.time}</td>
                  <td className="py-3 pr-4 font-bold">{s.scene}</td>
                  <td className="py-3 pr-4 text-slate-600">{s.visual}</td>
                  <td className="py-3 font-medium text-slate-900">{s.voiceover}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <div className="grid gap-4 md:grid-cols-3">
          {copyAngles.map((c, i) => (
            <Card key={i}>
              <div className="text-xs font-black uppercase text-emerald-700">{c.angle}</div>
              <h3 className="mt-1 text-base font-black text-slate-900">{c.headline}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">{c.primaryText}</p>
            </Card>
          ))}
        </div>

        {checklist.length > 0 && (
          <Card>
            <h2 className="text-sm font-black uppercase tracking-wider text-slate-400">
              Creator & Editor Delivery Checklist
            </h2>
            <ul className="mt-3 grid gap-2 md:grid-cols-2 text-sm">
              {checklist.map((line, i) => (
                <li key={i} className="rounded-xl bg-amber-50 p-3 font-semibold text-amber-950">
                  ✓ {line}
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </div>
  );
}
