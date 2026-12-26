import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { logger, createRequestId } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req?: Request) {
  const requestId = req?.headers.get("x-request-id") || createRequestId();
  const start = performance.now();
  const aiMode = process.env.ANTHROPIC_API_KEY ? "claude" : "regex_fallback";
  const headers = {
    "Cache-Control": "no-store, max-age=0",
    "x-request-id": requestId,
  };

  try {
    await db.execute(sql`select 1`);
    const dbLatencyMs = Number((performance.now() - start).toFixed(2));
    const uptimeSeconds = Math.floor(process.uptime());

    return Response.json(
      {
        ok: true,
        status: "healthy",
        service: "rfq-costing",
        timestamp: new Date().toISOString(),
        uptimeSeconds,
        dbLatencyMs,
        requestId,
        checks: {
          database: { status: "up", latencyMs: dbLatencyMs },
          aiExtractor: { mode: aiMode },
        },
      },
      { status: 200, headers }
    );
  } catch (e) {
    const dbLatencyMs = Number((performance.now() - start).toFixed(2));
    logger.error("health check failed", {
      route: "/api/health",
      requestId,
      durationMs: dbLatencyMs,
      err: e instanceof Error ? e.message : "Database connectivity error",
    });

    return Response.json(
      {
        ok: false,
        status: "degraded",
        service: "rfq-costing",
        timestamp: new Date().toISOString(),
        uptimeSeconds: Math.floor(process.uptime()),
        dbLatencyMs,
        requestId,
        checks: {
          database: { status: "down", latencyMs: dbLatencyMs },
          aiExtractor: { mode: aiMode },
        },
      },
      { status: 503, headers }
    );
  }
}
