"use client";

import { useState } from "react";
import { StatusBanner } from "@/components/ui/StatusBanner";

export interface TriggerRow {
  tableName: string;
  triggerName: string;
  functionName: string;
  status: string;
}

export interface AuditEntry {
  id: number;
  action: string;
  entity: string;
  entityId: string;
  actorEmail: string;
  at: string;
}

export interface TableMetric {
  label: string;
  table: string;
  count: number;
}

interface DiagnosticsClientProps {
  dbUp: boolean;
  errorMessage?: string | null;
  dbLatencyMs: number;
  triggers: TriggerRow[];
  aiMode: "claude" | "regex_fallback";
  aiCallsToday: number;
  aiDailyCap: number;
  recentFailedLogins: number;
  tableMetrics: TableMetric[];
  audits: AuditEntry[];
}

export function DiagnosticsClient({
  dbUp,
  errorMessage,
  dbLatencyMs,
  triggers,
  aiMode,
  aiCallsToday,
  aiDailyCap,
  recentFailedLogins,
  tableMetrics,
  audits,
}: DiagnosticsClientProps) {
  const [auditSearch, setAuditSearch] = useState("");
  const [probeLoading, setProbeLoading] = useState(false);
  const [probeResult, setProbeResult] = useState<{
    status: number;
    requestId: string | null;
    body: string;
  } | null>(null);

  const runHealthProbe = async () => {
    setProbeLoading(true);
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      const data = await res.json();
      setProbeResult({
        status: res.status,
        requestId: res.headers.get("x-request-id"),
        body: JSON.stringify(data, null, 2),
      });
    } catch (err) {
      setProbeResult({
        status: 0,
        requestId: null,
        body: JSON.stringify(
          { ok: false, error: err instanceof Error ? err.message : "Network error" },
          null,
          2
        ),
      });
    } finally {
      setProbeLoading(false);
    }
  };

  const filteredAudits = audits.filter((a) => {
    if (!auditSearch.trim()) return true;
    const q = auditSearch.toLowerCase();
    return (
      a.action.toLowerCase().includes(q) ||
      a.entity.toLowerCase().includes(q) ||
      a.entityId.toLowerCase().includes(q) ||
      a.actorEmail.toLowerCase().includes(q)
    );
  });

  const enforcedCount = triggers.filter((t) => t.status === "ENFORCED" || t.status === "ACTIVE").length;
  const triggersHealthy = dbUp && triggers.length > 0 && enforcedCount === triggers.length;

  return (
    <div className="space-y-6">
      {errorMessage && <StatusBanner variant="error" message={errorMessage} />}

      {/* Top Health KPI Strip */}
      <section aria-label="System Telemetry Summary" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-zinc-500">
            <span>PostgreSQL Probe</span>
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                dbUp
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900"
                  : "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900"
              }`}
            >
              {dbUp ? "UP" : "DOWN"}
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
              {dbLatencyMs}
            </span>
            <span className="text-xs text-zinc-500 font-mono">ms</span>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-zinc-500">
            <span>DB Integrity Triggers</span>
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                triggersHealthy
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900"
                  : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900"
              }`}
            >
              {triggersHealthy ? "ACTIVE" : "DEGRADED"}
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
              {enforcedCount}
            </span>
            <span className="text-xs text-zinc-500">of {triggers.length} enforced</span>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-zinc-500">
            <span>AI Intake Engine</span>
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                aiMode === "claude"
                  ? "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-900"
                  : "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900"
              }`}
            >
              {aiMode === "claude" ? "CLAUDE API" : "FALLBACK"}
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
              {aiCallsToday}
            </span>
            <span className="text-xs text-zinc-500">/ {aiDailyCap} daily calls</span>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-zinc-500">
            <span>Auth Fails (15m)</span>
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                recentFailedLogins >= 5
                  ? "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900"
                  : "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700"
              }`}
            >
              {recentFailedLogins >= 5 ? "ALERT" : "NORMAL"}
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
              {recentFailedLogins}
            </span>
            <span className="text-xs text-zinc-500">lockout at 5/IP</span>
          </div>
        </div>
      </section>

      {/* Live /api/health Probe & DB Triggers Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Triggers Table */}
        <section className="lg:col-span-7 rounded-xl border border-zinc-200 bg-white shadow-xs overflow-hidden dark:border-zinc-800 dark:bg-zinc-900">
          <div className="border-b border-zinc-200 px-5 py-3.5 dark:border-zinc-800">
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              PostgreSQL Governance Triggers
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Live introspection of <code className="font-mono">pg_trigger</code> enforcing append-only rate masters and immutable quote snapshots.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-zinc-200 text-left text-xs dark:divide-zinc-800">
              <thead className="bg-zinc-50 font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:bg-zinc-950">
                <tr>
                  <th className="px-4 py-2.5">Table</th>
                  <th className="px-4 py-2.5">Trigger</th>
                  <th className="px-4 py-2.5">Function</th>
                  <th className="px-4 py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {triggers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-zinc-500">
                      No custom triggers reported. Run database migrations (<code className="font-mono">npm run db:migrate</code>).
                    </td>
                  </tr>
                ) : (
                  triggers.map((t) => (
                    <tr key={`${t.tableName}:${t.triggerName}`}>
                      <td className="px-4 py-2.5 font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                        {t.tableName}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-zinc-600 dark:text-zinc-300">
                        {t.triggerName}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-zinc-500">{t.functionName}</td>
                      <td className="px-4 py-2.5 text-right">
                        <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-mono font-semibold text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900">
                          {t.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Live Health Probe Panel */}
        <section className="lg:col-span-5 rounded-xl border border-zinc-200 bg-white shadow-xs overflow-hidden dark:border-zinc-800 dark:bg-zinc-900 flex flex-col">
          <div className="border-b border-zinc-200 px-5 py-3.5 dark:border-zinc-800 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Live Endpoint Probe
              </h2>
              <p className="text-xs font-mono text-zinc-500 mt-0.5">GET /api/health</p>
            </div>
            <button
              type="button"
              onClick={runHealthProbe}
              disabled={probeLoading}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-amber-600 dark:hover:bg-amber-500 transition-colors"
            >
              {probeLoading ? "Probing..." : "Run Probe"}
            </button>
          </div>
          <div className="p-4 flex-1 flex flex-col justify-center">
            {!probeResult ? (
              <div className="rounded-lg border border-dashed border-zinc-300 p-6 text-center text-xs text-zinc-500 dark:border-zinc-700">
                Click <strong>Run Probe</strong> to execute a live health check and inspect HTTP status, latency, and <code className="font-mono">x-request-id</code>.
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span
                    className={`font-bold ${
                      probeResult.status === 200
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-red-600 dark:text-red-400"
                    }`}
                  >
                    HTTP {probeResult.status}
                  </span>
                  {probeResult.requestId && (
                    <span className="text-zinc-500 truncate max-w-[220px]" title={probeResult.requestId}>
                      x-request-id: {probeResult.requestId}
                    </span>
                  )}
                </div>
                <pre className="max-h-60 overflow-auto rounded-lg bg-slate-950 p-3 text-[11px] font-mono text-emerald-300 leading-relaxed">
                  {probeResult.body}
                </pre>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Table Inventory Strip */}
      <section aria-label="Database Table Counts" className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {tableMetrics.map((m) => (
          <div
            key={m.table}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="text-[10px] font-mono text-zinc-500 truncate" title={m.table}>
              {m.table}
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
              {m.count.toLocaleString("en-IN")}
            </div>
            <div className="text-[10px] text-zinc-500 truncate">{m.label}</div>
          </div>
        ))}
      </section>

      {/* Searchable Audit Log */}
      <section className="rounded-xl border border-zinc-200 bg-white shadow-xs overflow-hidden dark:border-zinc-800 dark:bg-zinc-900">
        <div className="border-b border-zinc-200 px-5 py-3.5 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Recent Audit Stream
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Latest 25 commercial, governance, AI intake, and export events.
            </p>
          </div>
          <input
            type="text"
            value={auditSearch}
            onChange={(e) => setAuditSearch(e.target.value)}
            placeholder="Filter by action, entity, actor..."
            aria-label="Filter audit events"
            className="w-full sm:w-64 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs text-zinc-900 placeholder-zinc-400 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-zinc-200 text-left text-xs dark:divide-zinc-800">
            <thead className="bg-zinc-50 font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:bg-zinc-950">
              <tr>
                <th className="px-4 py-2.5">Timestamp (UTC)</th>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Entity</th>
                <th className="px-4 py-2.5">Entity ID</th>
                <th className="px-4 py-2.5">Actor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {filteredAudits.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
                    No audit events match this filter.
                  </td>
                </tr>
              ) : (
                filteredAudits.map((a) => (
                  <tr key={a.id} className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40">
                    <td className="px-4 py-2.5 font-mono text-[11px] text-zinc-500 whitespace-nowrap">
                      {a.at.replace("T", " ").slice(0, 19)}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                      {a.action}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-zinc-600 dark:text-zinc-300">
                      {a.entity}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-zinc-500">{a.entityId}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                      {a.actorEmail}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
