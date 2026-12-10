"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { useLang } from "@/lib/use-lang";

type ClientId =
  | "claude-desktop"
  | "claude-code"
  | "chatgpt"
  | "cursor"
  | "gemini"
  | "antigravity"
  | "n8n";

export function ConnectAiClient({
  keys,
  tools,
}: {
  keys: Array<{
    id: string;
    name: string;
    prefix: string;
    usedCreditsThisMonth: number;
    monthlyCreditLimit: number | null;
  }>;
  tools: Array<{
    name: string;
    description: string;
    inputSchema: Record<string, any>;
  }>;
}) {
  const [lang] = useLang();
  const [selectedClient, setSelectedClient] = useState<ClientId>("claude-desktop");
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [testingMcp, setTestingMcp] = useState(false);
  const [mcpTestOutput, setMcpTestOutput] = useState<string | null>(null);
  const [origin, setOrigin] = useState("https://adseeq.com");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const mcpUrl = `${origin}/api/mcp`;

  const snippets: Record<ClientId, { label: string; subtitle: string; code: string }> = {
    "claude-desktop": {
      label: "Claude Desktop",
      subtitle: "~/Library/Application Support/Claude/claude_desktop_config.json",
      code: JSON.stringify(
        {
          mcpServers: {
            adseeq: {
              url: mcpUrl,
              headers: {
                Authorization: "Bearer YOUR_ADSEEQ_API_KEY",
              },
            },
          },
        },
        null,
        2
      ),
    },
    "claude-code": {
      label: "Claude Code CLI",
      subtitle: "Terminal command",
      code: `claude mcp add --transport http adseeq "${mcpUrl}" --header "Authorization: Bearer YOUR_ADSEEQ_API_KEY"`,
    },
    cursor: {
      label: "Cursor IDE",
      subtitle: ".cursor/mcp.json",
      code: JSON.stringify(
        {
          mcpServers: {
            adseeq: {
              url: mcpUrl,
              headers: {
                Authorization: "Bearer YOUR_ADSEEQ_API_KEY",
              },
            },
          },
        },
        null,
        2
      ),
    },
    antigravity: {
      label: "Antigravity IDE",
      subtitle: "~/.gemini/antigravity/mcp_config.json",
      code: JSON.stringify(
        {
          mcpServers: {
            adseeq: {
              serverUrl: mcpUrl,
              headers: {
                Authorization: "Bearer YOUR_ADSEEQ_API_KEY",
              },
            },
          },
        },
        null,
        2
      ),
    },
    gemini: {
      label: "Gemini CLI",
      subtitle: "~/.gemini/settings.json",
      code: JSON.stringify(
        {
          mcpServers: {
            adseeq: {
              httpUrl: mcpUrl,
              headers: {
                Authorization: "Bearer YOUR_ADSEEQ_API_KEY",
              },
            },
          },
        },
        null,
        2
      ),
    },
    chatgpt: {
      label: "ChatGPT Actions / GPT",
      subtitle: "HTTP Bearer Authentication + REST API v1",
      code: `Base URL: ${origin}/api/v1\nAuth Type: API Key (Bearer)\nEndpoints: /ads, /stores, /landers, /brands, /tiktok-shop, /trends`,
    },
    n8n: {
      label: "n8n / Make Automation",
      subtitle: "HTTP Request Node (POST JSON-RPC 2.0)",
      code: `curl -X POST "${mcpUrl}" \\\n  -H "Authorization: Bearer YOUR_ADSEEQ_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_winning_ads","arguments":{"country":"US","limit":10}}}'`,
    },
  };

  async function runLiveMcpPing() {
    setTestingMcp(true);
    try {
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      });
      const json = await res.json();
      setMcpTestOutput(JSON.stringify(json, null, 2));
    } finally {
      setTestingMcp(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-700">
            🤖 {lang === "en" ? "Model Context Protocol & Developer API" : "MCP Sunucusu & Geliştirici API"}
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight">
            {lang === "en" ? "Connect AI (MCP & REST API v1)" : "Connect AI (MCP & REST API v1)"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {lang === "en"
              ? "Query live AdSeeQ ads, stores, landers, TikTok Shop GMV and generate creative briefs directly inside Claude, ChatGPT, Cursor, Gemini and Antigravity."
              : "Claude, ChatGPT, Cursor, Gemini ve Antigravity içinden canlı AdSeeQ reklam, mağaza, huni ve TikTok Shop verilerini sorgulayın."}
          </p>
        </div>

        <Link
          href="/dashboard/account"
          className="rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-black text-white hover:bg-slate-800"
        >
          🔑 {lang === "en" ? `Manage API Keys (${keys.length} active)` : `API Anahtarları (${keys.length} aktif)`}
        </Link>
      </div>

      {/* Client Setup Selector */}
      <Card className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(snippets) as ClientId[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setSelectedClient(id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-black transition ${
                selectedClient === id
                  ? "bg-slate-950 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {snippets[id].label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-slate-500">{snippets[selectedClient].subtitle}</span>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(snippets[selectedClient].code).catch(() => {});
              setCopiedSnippet(true);
              setTimeout(() => setCopiedSnippet(false), 2000);
            }}
            className="rounded-lg bg-indigo-50 px-3 py-1 font-black text-indigo-700 hover:bg-indigo-100"
          >
            {copiedSnippet ? "✓ Copied" : lang === "en" ? "Copy Config" : "Kodu Kopyala"}
          </button>
        </div>

        <pre className="overflow-x-auto rounded-2xl bg-slate-950 p-4 text-xs leading-relaxed text-slate-100">
          <code>{snippets[selectedClient].code}</code>
        </pre>
      </Card>

      {/* Live Endpoint Test + 12 MCP Tools */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black">
              {lang === "en" ? `Available MCP Tools (${tools.length})` : `Hazır MCP Araçları (${tools.length})`}
            </h2>
            <p className="text-xs text-slate-500">POST {mcpUrl} (JSON-RPC 2.0)</p>
          </div>
          <button
            type="button"
            disabled={testingMcp}
            onClick={runLiveMcpPing}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-black text-white hover:bg-indigo-700"
          >
            {testingMcp ? "..." : lang === "en" ? "⚡ Test live tools/list" : "⚡ Canlı tools/list Test Et"}
          </button>
        </div>

        {mcpTestOutput && (
          <pre className="max-h-60 overflow-auto rounded-2xl bg-slate-950 p-4 text-[11px] text-emerald-300">
            <code>{mcpTestOutput}</code>
          </pre>
        )}

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <div key={tool.name} className="rounded-2xl border border-slate-200 p-3.5 text-xs">
              <div className="font-mono text-sm font-black text-indigo-700">{tool.name}</div>
              <p className="mt-1 text-slate-600">{tool.description}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* REST API v1 Endpoints Reference */}
      <Card className="space-y-3">
        <h2 className="text-base font-black">
          {lang === "en" ? "REST API v1 Endpoints (Bearer API Key)" : "REST API v1 Uç Noktaları"}
        </h2>
        <div className="grid gap-2.5 md:grid-cols-2 text-xs">
          {[
            { method: "GET", path: "/api/v1/ads?q=...&country=US&source=TIKTOK", desc: "Search multi-platform ads with spend & longevity" },
            { method: "GET", path: "/api/v1/stores?q=...&platform=SHOPIFY", desc: "Search ecommerce stores, traffic & tech stack" },
            { method: "GET", path: "/api/v1/landers?pageType=ADVERTORIAL", desc: "Query winning advertorial, listicle & quiz landers" },
            { method: "GET", path: "/api/v1/brands", desc: "List your tracked brands & recent launch alerts" },
            { method: "GET", path: "/api/v1/tiktok-shop?region=US", desc: "Query TikTok Shop SKUs with opportunity scores" },
            { method: "GET", path: "/api/v1/trends", desc: "Latest market snapshots & category counts" },
          ].map((ep) => (
            <div key={ep.path} className="rounded-xl border border-slate-200 p-3">
              <div className="flex items-center gap-2 font-mono font-black text-slate-900">
                <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] text-emerald-700">{ep.method}</span>
                <span className="truncate">{ep.path}</span>
              </div>
              <div className="mt-1 text-slate-500">{ep.desc}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
