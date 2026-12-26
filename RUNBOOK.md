# Production Operations & Incident Runbook (`rfq-costing`)

**Application:** Company A Precision Engineering — Commercial RFQ Costing & Quotation Platform  
**Maintainer:** Prayush Sinha  
**Audience:** L2/L3 Production Support, SRE, and Platform Engineers

---

## 1. Service Topology & Dependencies

| Component | Runtime / Port | Purpose | Failure Behavior |
| :--- | :--- | :--- | :--- |
| **Web & API App** | Next.js 16 standalone (`:3000`) | App Router SSR, Server Actions, PDF export, Health API | Container `HEALTHCHECK` restarts unhealthy pod |
| **PostgreSQL Database** | PostgreSQL 16 (`:5432`) / Neon Serverless | ACID transactional store, append-only rate triggers, immutable snapshots | `/api/health` returns HTTP `503` (`status: "degraded"`) |
| **Anthropic Claude API** | HTTPS outbound (`api.anthropic.com`) | Unstructured RFQ email extraction | Automatic deterministic regex fallback (`source: "fallback"`) |

### Local One-Command Stack
```bash
docker compose up --build
```
The `db-init` service runs Drizzle migrations, seeds demo roles, and seeds sample RFQs once PostgreSQL reports healthy; `app` starts after `db-init` completes successfully.

---

## 2. Health, Readiness & Diagnostics

### HTTP Probe (`GET /api/health`)
Unauthenticated, `Cache-Control: no-store, max-age=0`, emits correlation header `x-request-id`.

- **Healthy (`200 OK`):**
```json
{
  "ok": true,
  "status": "healthy",
  "service": "rfq-costing",
  "timestamp": "2026-12-26T05:00:00.000Z",
  "uptimeSeconds": 1842,
  "dbLatencyMs": 3.84,
  "requestId": "9f1c...",
  "checks": {
    "database": { "status": "up", "latencyMs": 3.84 },
    "aiExtractor": { "mode": "regex_fallback" }
  }
}
```
- **Degraded (`503 Service Unavailable`):** `ok: false`, `status: "degraded"`, `checks.database.status: "down"`.

### In-App Diagnostics Console (`/diagnostics`)
Authenticated L2/L3 view displaying live DB probe latency, `pg_trigger` enforcement status on `quote_snapshots` and rate master tables, AI extraction mode & daily quota, 15-minute auth failure count, table row counts, a browser `/api/health` probe runner, and the searchable `audit_log` stream.

---

## 3. Structured JSON Logging & Query Recipes

All critical routes emit single-line JSON via `src/lib/logger.ts` with automatic redaction of passwords, tokens, cookies, API keys, and raw email prose (`[REDACTED]`).

Fields: `{ ts, level, service, msg, requestId?, route?, durationMs?, ...meta }`.

### Docker / Linux CLI
```bash
# Stream only errors
docker compose logs -f app | grep '"level":"error"'

# Trace a single request across logs
docker compose logs app | grep '<x-request-id>'

# Check AI fallback frequency
docker compose logs app | grep '"route":"ai.extract"'
```

### Splunk / Grafana Loki / CloudWatch
- **Splunk:** `service="rfq-costing" level="error" | stats count by route, msg`
- **Grafana Loki (LogQL):** `{service="rfq-costing"} | json | level="warn" or level="error"`
- **CloudWatch Logs Insights:** `fields ts, level, route, durationMs, requestId, msg | filter level = "error" | sort ts desc | limit 50`

---

## 4. Incident Triage Playbooks (Top 6 Scenarios)

### Incident 1: `GET /api/health` Returns `503 Service Unavailable`
- **Symptoms:** Load balancer or Docker `HEALTHCHECK` fails; `/diagnostics` cannot load.
- **Triage:**
  1. Check PostgreSQL container/Neon branch state (`docker compose ps` or Neon Console).
  2. Verify `DATABASE_URL` uses the Neon pooled endpoint (`-pooler`) with `?sslmode=require`.
  3. Check logs for `health check failed` and verify connection pool limits (`max: 5` in `src/db/client.ts`).
- **Verify:** Simulate recovery with `docker compose start postgres` and confirm `curl -s http://localhost:3000/api/health` returns HTTP `200`.

### Incident 2: User Account Locked Out on Login
- **Symptoms:** Login displays *"Too many failed attempts. Account locked for 15 minutes."*
- **Root Cause:** DB-backed brute-force throttle (`src/lib/auth/throttle.ts`) blocks after 5 failed attempts from the same `(email, ip)` within 15 minutes.
- **Resolution (Safe Operator Unlock):**
  ```sql
  DELETE FROM login_attempts
  WHERE email = 'estimator@companya.in'
    AND at > NOW() - INTERVAL '15 minutes';
  ```
  Wait or verify immediately — no app restart required.

### Incident 3: Claude AI Extraction Timing Out or Rate-Limited
- **Symptoms:** Log warnings with `"route":"ai.extract"`, `"reason":"api_error"`, or `"reason":"schema_validation_failed"`.
- **Impact:** **Zero downtime.** Intake automatically switches to `src/lib/ai/fallback.ts` (deterministic regex parser) and keeps source-quote verification active.
- **Resolution:** Check `ANTHROPIC_API_KEY` validity, API quota, and outbound egress to `api.anthropic.com`. Check daily user cap in `ai_usage` (`AI_DAILY_CAP`, default `20`).

### Incident 4: Quote Save Fails with Optimistic Lock Conflict (`409`)
- **Symptoms:** User sees *Concurrent Edit Detected* banner; log contains `"route":"quotes.saveCosting"`, `"status":409`.
- **Root Cause:** Another session incremented `quotes.version` between load and save.
- **Resolution:** Expected data-integrity protection. Instruct estimator to click **Reload Page** to pull the latest version before re-applying changes. **Never bypass `version` checks in SQL.**

### Incident 5: Rate Master `UPDATE` / `DELETE` Blocked by PostgreSQL Error
- **Symptoms:** Database raises trigger exception referencing append-only policy.
- **Root Cause:** Migration `0002_rates_append_only.sql` attaches DB-level triggers blocking destructive mutation on `rate_materials`, `rate_machines`, and `rate_params`.
- **Resolution:** Expected audit control. **Never drop the trigger.** Always `INSERT` a new rate row with `effective_from >= CURRENT_DATE`.

### Incident 6: Quotation PDF Export Returns `400 Bad Request`
- **Symptoms:** `GET /api/quotes/:id/pdf` returns *"Cannot generate PDF: quote has no frozen snapshot."*
- **Root Cause:** Rule 4 forbids exporting live/unapproved pricing. Only approved quotes with a row in `quote_snapshots` can render PDFs.
- **Resolution:** Complete costing and submit for approval (`<= ₹25L` auto-approves & seals; `> ₹25L` requires Sales Head approval in `/approvals`).

---

## 5. Backup, Restore & Safe Reset Commands

```bash
# Backup PostgreSQL database
pg_dump "$DATABASE_URL" -Fc -f backup_$(date +%Y%m%d_%H%M%S).dump

# Restore to a fresh database
pg_restore --clean --if-exists -d "$DATABASE_URL" backup_file.dump

# Apply schema migrations
npm run db:migrate

# Re-seed demo users & baseline data (idempotent)
npm run db:seed:users && npm run db:seed

# Full demo reset (DEVELOPMENT / DEMO ONLY — never run on production)
npm run db:reset
```
