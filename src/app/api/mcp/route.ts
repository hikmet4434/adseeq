import { NextResponse } from "next/server";
import { authenticateApiRequest } from "@/lib/api-key-auth";
import { executeMcpTool, handleMcpPublicMethod, type McpRpcRequest } from "@/lib/mcp-server";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as McpRpcRequest | null;
  if (!body || typeof body !== "object" || !body.method) {
    return NextResponse.json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid JSON-RPC request" } }, { status: 400 });
  }

  const publicReply = await handleMcpPublicMethod(body);
  if (publicReply) return NextResponse.json(publicReply);

  if (body.method !== "tools/call") {
    return NextResponse.json({ jsonrpc: "2.0", id: body.id ?? null, error: { code: -32601, message: `Method not found: ${body.method}` } }, { status: 404 });
  }

  const auth = await authenticateApiRequest(request, 1);
  if (!auth.ok) return auth.response;

  const params = body.params || {};
  const toolName = typeof params.name === "string" ? params.name : "";
  const args = (params.arguments && typeof params.arguments === "object" ? params.arguments : {}) as Record<string, unknown>;

  try {
    const result = await executeMcpTool(toolName, args, auth.user.id);
    return NextResponse.json({
      jsonrpc: "2.0",
      id: body.id ?? null,
      result: {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "TOOL_EXECUTION_FAILED";
    return NextResponse.json({
      jsonrpc: "2.0",
      id: body.id ?? null,
      error: { code: -32602, message }
    }, { status: message.startsWith("UNKNOWN_TOOL") ? 404 : 400 });
  }
}
