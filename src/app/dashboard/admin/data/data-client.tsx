"use client";

import { Card } from "@/components/ui/card";
import { AdminNav } from "@/components/admin/admin-nav";
import { ApifyIngestForm } from "@/components/admin/apify-ingest-form";
import { useLang } from "@/lib/use-lang";
import { useT } from "@/lib/i18n";

export type JobRow = { id: string; source: string; type: string; status: string; recordsImported: number; recordsFailed: number; errorMessage: string | null };

export type SemanticStatusRow = { mode: string | null; total: number; embedded: number; pending: number; running: boolean; lastRunAt: string | null; lastError: string | null };

export function AdminDataClient({ ads, stores, users, jobs, configured, semantic = null }: { ads: number; stores: number; users: number; jobs: JobRow[]; configured: boolean; semantic?: SemanticStatusRow | null }) {
  const [lang] = useLang();
  const t = useT();
  void lang;
  return <div><h1 className="mb-2 text-3xl font-black">{t("adminData.title")}</h1><p className="mb-6 text-slate-500">{t("adminData.subtitle")}</p><AdminNav /><div className="grid gap-4 md:grid-cols-3"><Card><b className="text-3xl">{ads}</b><br />{t("adminData.ads")}</Card><Card><b className="text-3xl">{stores}</b><br />{t("adminData.stores")}</Card><Card><b className="text-3xl">{users}</b><br />{t("adminData.users")}</Card></div><Card className="mt-5"><div className="mb-4"><h2 className="text-xl font-black">{t("adminData.metaAdsTitle")}</h2><p className="mt-1 text-sm text-slate-500">{t("adminData.metaAdsDesc")}</p></div><ApifyIngestForm configured={configured} /></Card>{semantic && <Card className="mt-5"><h2 className="font-black">{t("adminData.semanticTitle")}</h2><p className="mt-1 text-sm text-slate-500">{t("adminData.semanticDesc")}</p><div className="mt-3 grid gap-3 text-sm sm:grid-cols-4"><div className="rounded-xl bg-slate-50 p-3"><b className="text-xl">{semantic.embedded}/{semantic.total}</b><br />{t("adminData.semanticIndexed")}</div><div className="rounded-xl bg-slate-50 p-3"><b className="text-xl">{semantic.pending}</b><br />{t("adminData.semanticPending")}</div><div className="rounded-xl bg-slate-50 p-3"><b className="text-xl">{semantic.mode === "pgvector" ? "pgvector" : t("adminData.semanticArray")}</b><br />{t("adminData.semanticMode")}</div><div className="rounded-xl bg-slate-50 p-3"><b>{semantic.running ? t("adminData.semanticRunning") : semantic.lastRunAt ? new Date(semantic.lastRunAt).toLocaleString("tr-TR") : "—"}</b><br />{t("adminData.semanticLastRun")}</div></div>{semantic.lastError && <p className="mt-2 text-sm text-rose-600">{semantic.lastError}</p>}</Card>}<Card className="mt-5"><h2 className="mb-3 font-black">{t("adminData.ingestJobs")}</h2>{jobs.map((j) => <div key={j.id} className="border-t py-3 text-sm"><b>{j.source} · {j.type}</b><div className="text-slate-500">{j.status} · {j.recordsImported} {t("adminData.ok")} · {j.recordsFailed} {t("adminData.failed")}</div>{j.errorMessage && <div className="text-rose-600">{j.errorMessage}</div>}</div>)}{!jobs.length && <p className="text-sm text-slate-500">{t("adminData.noJobs")}</p>}</Card></div>;
}
