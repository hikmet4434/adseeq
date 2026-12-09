import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/current-user";
import { MCP_TOOLS } from "@/lib/mcp-server";
import { ConnectAiClient } from "./connect-ai-client";

export default async function ConnectAiPage() {
  const user = await requireUser();

  const keys = await prisma.apiKey.findMany({
    where: { userId: user.id, revokedAt: null },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      prefix: true,
      usedCreditsThisMonth: true,
      monthlyCreditLimit: true,
    },
  });

  return (
    <ConnectAiClient
      keys={keys}
      tools={MCP_TOOLS.map((t) => ({
        name: t.name,
        description: t.description,
        inputSchema: t.inputSchema as Record<string, any>,
      }))}
    />
  );
}
