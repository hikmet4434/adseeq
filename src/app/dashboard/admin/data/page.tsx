import { AdminDataClient } from "./data-client";
import { requireAdmin } from "@/lib/auth/current-user";
import { prisma } from "@/lib/db";
import { semanticStatus } from "@/lib/semantic/worker";

export default async function AdminDataPage() {
  await requireAdmin();
  const [ads, stores, users, jobs] = await Promise.all([prisma.ad.count(), prisma.store.count(), prisma.user.count(), prisma.ingestJob.findMany({ orderBy: { createdAt: "desc" }, take: 10 })]);
  // Akıllı arama kapalıysa kart hiç gösterilmez; durum okunamazsa sayfa yine açılır.
  const semantic = await semanticStatus().catch(() => null);
  return <AdminDataClient semantic={semantic?.enabled ? { mode: semantic.mode, total: semantic.total, embedded: semantic.embedded, pending: semantic.pending, running: semantic.running, lastRunAt: semantic.lastRunAt, lastError: semantic.lastError } : null} ads={ads} stores={stores} users={users} configured={Boolean(process.env.APIFY_TOKEN)} jobs={jobs.map((j) => ({ id: j.id, source: j.source === "apify" ? "Meta veri kaynağı" : j.source, type: j.type, status: j.status, recordsImported: j.recordsImported, recordsFailed: j.recordsFailed, errorMessage: j.errorMessage ? j.errorMessage.replace(/APIFY/g, "VERI_KAYNAGI") : null }))} />;
}
