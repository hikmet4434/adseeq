import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/current-user";
import { hasPaidPlan, planFromUser } from "@/lib/plans";
import { usageSummary } from "@/lib/quota";
import { AccountClient } from "./account-client";

export default async function AccountPage() {
  const user = await requireUser();
  const plan = planFromUser(user as never);
  const isPaid = hasPaidPlan(user as never) || user.role === "ADMIN";

  const [profile, usageRows, payments, apiKeys] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        locale: true,
        currency: true,
        theme: true,
        createdAt: true,
      },
    }),
    usageSummary(user.id),
    prisma.payment.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.apiKey.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        name: true,
        prefix: true,
        lastUsedAt: true,
        revokedAt: true,
        monthlyCreditLimit: true,
        usedCreditsThisMonth: true,
        createdAt: true,
      },
    }),
  ]);

  const serializedUsage = (Array.isArray(usageRows) ? usageRows : []).map((row: any) => ({
    metric: String(row.metric || ""),
    used: Number(row.used ?? 0),
    limit: row.limit === null || row.limit === undefined ? null : Number(row.limit),
    remaining: row.remaining === null || row.remaining === undefined ? null : Number(row.remaining),
    resetAt: row.resetAt ? new Date(row.resetAt).toISOString() : null,
  }));

  const serializedPayments = payments.map((p) => ({
    id: p.id,
    amountCents: p.amountCents,
    currency: p.currency,
    status: p.status,
    provider: p.provider,
    description: p.description,
    creditGranted: p.creditGranted,
    paidAt: p.paidAt ? p.paidAt.toISOString() : null,
    createdAt: p.createdAt.toISOString(),
  }));

  const serializedKeys = apiKeys.map((k) => ({
    id: k.id,
    name: k.name,
    prefix: k.prefix,
    lastUsedAt: k.lastUsedAt ? k.lastUsedAt.toISOString() : null,
    revokedAt: k.revokedAt ? k.revokedAt.toISOString() : null,
    monthlyCreditLimit: k.monthlyCreditLimit,
    usedCreditsThisMonth: k.usedCreditsThisMonth,
    createdAt: k.createdAt.toISOString(),
  }));

  return (
    <AccountClient
      user={{
        id: profile.id,
        name: profile.name || "",
        email: profile.email,
        role: profile.role,
        locale: profile.locale === "tr" ? "tr" : "en",
        currency: (["EUR", "USD", "GBP", "TRY"].includes(profile.currency || "")
          ? profile.currency
          : "EUR") as "EUR" | "USD" | "GBP" | "TRY",
        theme: profile.theme === "dark" ? "dark" : "light",
        createdAt: profile.createdAt.toISOString(),
      }}
      plan={{ code: plan.code, name: plan.name, monthlyPriceEur: plan.monthlyPriceEur }}
      isPaid={isPaid}
      usage={serializedUsage}
      payments={serializedPayments}
      initialApiKeys={serializedKeys}
    />
  );
}
