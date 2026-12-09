import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/current-user";
import { LauncherClient } from "./launcher-client";

export default async function LauncherPage() {
  const user = await requireUser();

  const [plans, calculations] = await Promise.all([
    prisma.adLaunchPlan.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.savedCalculation.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  return (
    <LauncherClient
      initialPlans={plans.map((p) => ({
        id: p.id,
        name: p.name,
        platform: p.platform,
        objective: p.objective,
        dailyBudgetEur: p.dailyBudgetEur,
        targetCpaEur: p.targetCpaEur,
        targetRoas: p.targetRoas,
        countries: p.countries,
        campaigns: Array.isArray(p.campaigns) ? (p.campaigns as any[]) : [],
        creatives: Array.isArray(p.creatives) ? (p.creatives as any[]) : [],
        status: p.status,
        createdAt: p.createdAt.toISOString(),
      }))}
      initialCalculations={calculations.map((c) => ({
        id: c.id,
        type: c.type,
        name: c.name,
        inputs: (c.inputs as Record<string, any>) || {},
        outputs: (c.outputs as Record<string, any>) || {},
        createdAt: c.createdAt.toISOString(),
      }))}
    />
  );
}
