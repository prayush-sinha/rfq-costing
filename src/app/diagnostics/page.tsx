import { sql, desc, eq, gt } from "drizzle-orm";
import { db } from "@/db/client";
import {
  auditLog,
  users,
  aiUsage,
  loginAttempts,
  rfqs,
  parts,
  quotes,
  quoteSnapshots,
  rateMaterials,
  rateMachines,
  pastQuotes,
} from "@/db/schema";
import { requireUser } from "@/lib/auth/guards";
import { isDemoModeEnabled } from "@/lib/auth/demo";
import { todayIST } from "@/lib/rfqs/urgency";
import { Navbar } from "@/components/Navbar";
import { DiagnosticsClient, TriggerRow, AuditEntry, TableMetric } from "./DiagnosticsClient";

export const dynamic = "force-dynamic";

const DAILY_AI_CAP = Number(process.env.AI_DAILY_CAP || 20);

async function loadDiagnosticsSnapshot() {
  const today = todayIST();
  const fifteenMinsAgo = new Date(Date.now() - 15 * 60 * 1000);

  const dbStart = performance.now();
  await db.execute(sql`select 1`);
  const dbLatencyMs = Number((performance.now() - dbStart).toFixed(2));

  const [
    triggerRes,
    recentAudits,
    aiUsageRes,
    lockoutRes,
    rfqCount,
    partCount,
    quoteCount,
    snapCount,
    matCount,
    machCount,
    pastQuoteCount,
    auditCount,
    pendingRows,
  ] = await Promise.all([
    db.execute(sql`
      SELECT
        c.relname AS table_name,
        t.tgname AS trigger_name,
        p.proname AS function_name,
        CASE t.tgenabled
          WHEN 'O' THEN 'ENFORCED'
          WHEN 'D' THEN 'DISABLED'
          ELSE 'ACTIVE'
        END AS status
      FROM pg_trigger t
      JOIN pg_class c ON c.oid = t.tgrelid
      JOIN pg_proc p ON p.oid = t.tgfoid
      WHERE NOT t.tgisinternal
        AND c.relname IN ('quote_snapshots', 'rate_materials', 'rate_machines', 'rate_params')
      ORDER BY c.relname, t.tgname
    `),
    db
      .select({
        id: auditLog.id,
        action: auditLog.action,
        entity: auditLog.entity,
        entityId: auditLog.entityId,
        actorEmail: users.email,
        at: auditLog.at,
      })
      .from(auditLog)
      .leftJoin(users, eq(auditLog.actorId, users.id))
      .orderBy(desc(auditLog.at))
      .limit(25),
    db
      .select({ totalCalls: sql<number>`coalesce(sum(${aiUsage.calls}), 0)::int` })
      .from(aiUsage)
      .where(eq(aiUsage.day, today)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(loginAttempts)
      .where(gt(loginAttempts.at, fifteenMinsAgo)),
    db.select({ count: sql<number>`count(*)::int` }).from(rfqs),
    db.select({ count: sql<number>`count(*)::int` }).from(parts),
    db.select({ count: sql<number>`count(*)::int` }).from(quotes),
    db.select({ count: sql<number>`count(*)::int` }).from(quoteSnapshots),
    db.select({ count: sql<number>`count(*)::int` }).from(rateMaterials),
    db.select({ count: sql<number>`count(*)::int` }).from(rateMachines),
    db.select({ count: sql<number>`count(*)::int` }).from(pastQuotes),
    db.select({ count: sql<number>`count(*)::int` }).from(auditLog),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(quotes)
      .where(eq(quotes.status, "pending_approval")),
  ]);

  const triggers: TriggerRow[] = (triggerRes.rows as Record<string, unknown>[]).map((r) => ({
    tableName: String(r.table_name),
    triggerName: String(r.trigger_name),
    functionName: String(r.function_name),
    status: String(r.status),
  }));

  const audits: AuditEntry[] = recentAudits.map((a) => ({
    id: a.id,
    action: a.action,
    entity: a.entity,
    entityId: a.entityId,
    actorEmail: a.actorEmail ?? "system",
    at: a.at.toISOString(),
  }));

  const tableMetrics: TableMetric[] = [
    { label: "RFQs", table: "rfqs", count: rfqCount[0]?.count ?? 0 },
    { label: "Parts", table: "parts", count: partCount[0]?.count ?? 0 },
    { label: "Quotes", table: "quotes", count: quoteCount[0]?.count ?? 0 },
    { label: "Sealed Snapshots", table: "quote_snapshots", count: snapCount[0]?.count ?? 0 },
    { label: "Material Rates", table: "rate_materials", count: matCount[0]?.count ?? 0 },
    { label: "Machine Rates", table: "rate_machines", count: machCount[0]?.count ?? 0 },
    { label: "Historical Quotes", table: "past_quotes", count: pastQuoteCount[0]?.count ?? 0 },
    { label: "Audit Events", table: "audit_log", count: auditCount[0]?.count ?? 0 },
  ];

  return {
    dbLatencyMs,
    triggers,
    audits,
    tableMetrics,
    aiMode: (process.env.ANTHROPIC_API_KEY ? "claude" : "regex_fallback") as "claude" | "regex_fallback",
    aiCallsToday: aiUsageRes[0]?.totalCalls ?? 0,
    recentFailedLogins: lockoutRes[0]?.count ?? 0,
    pendingApprovalsCount: pendingRows[0]?.count ?? 0,
  };
}

export default async function DiagnosticsPage() {
  const user = await requireUser();
  const demoMode = isDemoModeEnabled();
  const {
    dbLatencyMs,
    triggers,
    audits,
    tableMetrics,
    aiMode,
    aiCallsToday,
    recentFailedLogins,
    pendingApprovalsCount,
  } = await loadDiagnosticsSnapshot();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 font-sans">
      <Navbar
        user={user}
        demoMode={demoMode}
        pendingApprovalsCount={pendingApprovalsCount}
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-zinc-500 uppercase tracking-wider">
            <span>Operations &amp; Support</span>
            <span>•</span>
            <span>L2/L3 Diagnostics Console</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            System Health &amp; Governance Telemetry
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 max-w-3xl">
            Live database probe latency, PostgreSQL engine integrity triggers, AI extraction mode and daily quota, auth throttle events, and immutable audit stream.
          </p>
        </div>

        <DiagnosticsClient
          dbLatencyMs={dbLatencyMs}
          triggers={triggers}
          aiMode={aiMode}
          aiCallsToday={aiCallsToday}
          aiDailyCap={DAILY_AI_CAP}
          recentFailedLogins={recentFailedLogins}
          tableMetrics={tableMetrics}
          audits={audits}
        />
      </main>
    </div>
  );
}
