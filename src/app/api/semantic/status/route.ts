import { NextResponse } from "next/server";
import { getApiAdmin } from "@/lib/admin-api";
import { semanticStatus } from "@/lib/semantic/worker";

export const dynamic = "force-dynamic";

/** GET /api/semantic/status — yalnız yönetici. Gizli bilgi döndürmez. */
export async function GET() {
  const admin = await getApiAdmin();
  if (!admin) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  try {
    return NextResponse.json(await semanticStatus(), { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ enabled: true, error: "STATUS_UNAVAILABLE", lastError: String((error as Error)?.message || error).slice(0, 200) }, { status: 500 });
  }
}
