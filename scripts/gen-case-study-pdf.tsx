import React from "react";
import path from "node:path";
import fs from "node:fs";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  pdf,
} from "@react-pdf/renderer";

const PALETTE = {
  navy: "#0F172A",
  slate: "#334155",
  muted: "#64748B",
  border: "#CBD5E1",
  surface: "#F8FAFC",
  white: "#FFFFFF",
  amber: "#D97706",
  amberSoft: "#FEF3C7",
  amberDark: "#92400E",
  emerald: "#059669",
  emeraldSoft: "#ECFDF5",
  emeraldDark: "#065F46",
  redSoft: "#FEF2F2",
  redDark: "#991B1B",
};

const s = StyleSheet.create({
  page: {
    width: 960,
    height: 540,
    backgroundColor: PALETTE.white,
    paddingTop: 34,
    paddingBottom: 30,
    paddingHorizontal: 40,
    fontFamily: "Helvetica",
    color: PALETTE.navy,
    justifyContent: "space-between",
  },
  header: {
    borderBottomWidth: 2,
    borderBottomColor: PALETTE.navy,
    paddingBottom: 10,
    marginBottom: 16,
  },
  kickerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 5,
  },
  kicker: {
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    color: PALETTE.amber,
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  badge: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: PALETTE.slate,
    backgroundColor: PALETTE.surface,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 0.75,
    borderColor: PALETTE.border,
  },
  actionTitle: {
    fontSize: 18.5,
    fontFamily: "Helvetica-Bold",
    color: PALETTE.navy,
    lineHeight: 1.28,
  },
  body: {
    flex: 1,
    justifyContent: "center",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 0.75,
    borderTopColor: PALETTE.border,
    paddingTop: 8,
    fontSize: 8,
    color: PALETTE.muted,
  },
  // Slide 1
  twoCol: {
    flexDirection: "row",
    gap: 20,
    alignItems: "stretch",
  },
  contextCard: {
    flex: 1.15,
    backgroundColor: PALETTE.navy,
    color: PALETTE.white,
    borderRadius: 8,
    padding: 20,
    justifyContent: "space-between",
  },
  metricsCol: {
    flex: 1,
    gap: 12,
    justifyContent: "space-between",
  },
  metricBox: {
    backgroundColor: PALETTE.surface,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: PALETTE.amber,
    borderWidth: 0.75,
    borderColor: PALETTE.border,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  metricValue: {
    fontSize: 22,
    fontFamily: "Helvetica-Bold",
    color: PALETTE.navy,
  },
  metricLabel: {
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    color: PALETTE.amberDark,
    textTransform: "uppercase",
    marginTop: 2,
    letterSpacing: 0.6,
  },
  metricDesc: {
    fontSize: 9.5,
    color: PALETTE.slate,
    marginTop: 4,
    lineHeight: 1.35,
  },
  // Slide 2: 2x2 grid
  grid2x2: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
  },
  quadCard: {
    width: "48.8%",
    backgroundColor: PALETTE.surface,
    borderRadius: 8,
    borderWidth: 0.75,
    borderColor: PALETTE.border,
    borderTopWidth: 3,
    borderTopColor: PALETTE.navy,
    padding: 16,
    minHeight: 152,
    justifyContent: "space-between",
  },
  quadNum: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: PALETTE.amber,
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  quadTitle: {
    fontSize: 13.5,
    fontFamily: "Helvetica-Bold",
    color: PALETTE.navy,
    marginBottom: 6,
  },
  quadBody: {
    fontSize: 10,
    color: PALETTE.slate,
    lineHeight: 1.45,
  },
  quadImpact: {
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    color: PALETTE.redDark,
    backgroundColor: PALETTE.redSoft,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 4,
    marginTop: 10,
    alignSelf: "flex-start",
  },
  // Slide 3: Operating model flow
  flowRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 8,
    marginBottom: 20,
  },
  flowStep: {
    flex: 1,
    backgroundColor: PALETTE.navy,
    borderRadius: 6,
    padding: 12,
    justifyContent: "space-between",
    minHeight: 118,
  },
  flowStepAccent: {
    flex: 1,
    backgroundColor: PALETTE.amber,
    borderRadius: 6,
    padding: 12,
    justifyContent: "space-between",
    minHeight: 118,
  },
  flowArrow: {
    width: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  flowArrowText: {
    fontSize: 14,
    fontFamily: "Helvetica-Bold",
    color: PALETTE.amber,
  },
  pillarRow: {
    flexDirection: "row",
    gap: 14,
  },
  pillarCard: {
    flex: 1,
    backgroundColor: PALETTE.surface,
    borderRadius: 8,
    borderWidth: 0.75,
    borderColor: PALETTE.border,
    borderTopWidth: 3,
    borderTopColor: PALETTE.emerald,
    padding: 14,
    minHeight: 124,
  },
  // Slide 4: Guardrails comparison
  guardrailCard: {
    flex: 1,
    borderRadius: 8,
    borderWidth: 1,
    padding: 18,
    minHeight: 270,
  },
  opsStrip: {
    marginTop: 14,
    backgroundColor: PALETTE.navy,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  // Slide 5: KPI table + rollout
  table: {
    borderRadius: 6,
    borderWidth: 0.75,
    borderColor: PALETTE.border,
    overflow: "hidden",
    marginBottom: 18,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: PALETTE.navy,
    color: PALETTE.white,
    paddingVertical: 9,
    paddingHorizontal: 12,
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderTopWidth: 0.75,
    borderTopColor: PALETTE.border,
    fontSize: 9.5,
    alignItems: "center",
  },
  roadmapRow: {
    flexDirection: "row",
    gap: 14,
  },
  phaseCard: {
    flex: 1,
    backgroundColor: PALETTE.surface,
    borderRadius: 8,
    borderWidth: 0.75,
    borderColor: PALETTE.border,
    borderLeftWidth: 4,
    borderLeftColor: PALETTE.amber,
    padding: 13,
  },
});

function Footer({ slide }: { slide: number }) {
  return (
    <View style={s.footer}>
      <Text>Company A Precision Engineering Pvt. Ltd. | Commercial RFQ Transformation Case Study</Text>
      <Text>Prepared by Prayush Sinha  •  Slide {slide} of 5</Text>
    </View>
  );
}

export const CaseStudyDeck = () => (
  <Document
    title="Digitizing Enterprise RFQ Quoting for a Tier-1 Automotive Supplier"
    author="Prayush Sinha"
    subject="PwC & Celonis Executive Transformation Case Study"
  >
    {/* SLIDE 1 */}
    <Page size={[960, 540]} style={s.page}>
      <View style={s.header}>
        <View style={s.kickerRow}>
          <Text style={s.kicker}>01  •  Executive Summary &amp; Problem Statement</Text>
          <Text style={s.badge}>TIER-1 AUTOMOTIVE CASE STUDY</Text>
        </View>
        <Text style={s.actionTitle}>
          Manual Excel quoting costs Company A ~INR 1.27 Cr/year in missed OEM deadlines and unchecked margin risk
        </Text>
      </View>

      <View style={s.body}>
        <View style={s.twoCol}>
          <View style={s.contextCard}>
            <View>
              <Text style={{ fontSize: 9, fontFamily: "Helvetica-Bold", color: "#FBBF24", letterSpacing: 1.2, textTransform: "uppercase" }}>
                Client Context &amp; Mandate
              </Text>
              <Text style={{ fontSize: 16, fontFamily: "Helvetica-Bold", color: "#FFFFFF", marginTop: 8, lineHeight: 1.3 }}>
                Company A Precision Engineering Pvt. Ltd.
              </Text>
              <Text style={{ fontSize: 10, color: "#CBD5E1", marginTop: 4 }}>
                Chakan MIDC, Pune — Forged &amp; CNC-Machined Components
              </Text>

              <View style={{ marginTop: 18, gap: 10 }}>
                <Text style={{ fontSize: 10, color: "#E2E8F0", lineHeight: 1.45 }}>
                  • Key OEM Customers: Tata Motors, Bajaj Auto, Mahindra &amp; Mahindra, and Dana India.
                </Text>
                <Text style={{ fontSize: 10, color: "#E2E8F0", lineHeight: 1.45 }}>
                  • Core Process: End-to-end commercial RFQ intake, cycle-time costing, margin approval, and formal GST quotation release.
                </Text>
                <Text style={{ fontSize: 10, color: "#E2E8F0", lineHeight: 1.45 }}>
                  • Diagnostic Finding: Disconnected spreadsheets caused delayed submissions, silent rate drift, and zero audit trail on bids exceeding INR 25 Lakhs.
                </Text>
              </View>
            </View>

            <View style={{ borderTopWidth: 0.75, borderTopColor: "#334155", paddingTop: 12, marginTop: 16 }}>
              <Text style={{ fontSize: 9, fontFamily: "Helvetica-Bold", color: "#FBBF24" }}>
                TRANSFORMATION OUTCOME
              </Text>
              <Text style={{ fontSize: 10, color: "#F8FAFC", marginTop: 3 }}>
                Governed Next.js 16 + PostgreSQL 16 CPQ platform delivering deterministic costing, DB-enforced controls, and full L2/L3 observability.
              </Text>
            </View>
          </View>

          <View style={s.metricsCol}>
            <View style={s.metricBox}>
              <Text style={s.metricValue}>9 Days  vs  4-Day SLA</Text>
              <Text style={s.metricLabel}>2.25x Slower Than OEM Expectation</Text>
              <Text style={s.metricDesc}>
                Manual handoffs between estimators and Sales Head push commercial turnaround far beyond Tata/Bajaj sourcing windows.
              </Text>
            </View>

            <View style={s.metricBox}>
              <Text style={s.metricValue}>2.5 hrs  /  Part</Text>
              <Text style={s.metricLabel}>Manual Estimation Effort</Text>
              <Text style={s.metricDesc}>
                Estimators hunt across static Excel files for steel rates, machine hourly rates, scrap recovery credits, and past routing benchmarks.
              </Text>
            </View>

            <View style={s.metricBox}>
              <Text style={s.metricValue}>~INR 1.27 Cr  /  Year</Text>
              <Text style={s.metricLabel}>5% RFQ Drop-Off Revenue Leak</Text>
              <Text style={s.metricDesc}>
                High-value quotes disqualified due to missed deadlines and formula/rounding errors eroding bid competitiveness.
              </Text>
            </View>
          </View>
        </View>
      </View>

      <Footer slide={1} />
    </Page>

    {/* SLIDE 2 */}
    <Page size={[960, 540]} style={s.page}>
      <View style={s.header}>
        <View style={s.kickerRow}>
          <Text style={s.kicker}>02  •  Root-Cause Diagnostic (MECE Breakdown)</Text>
          <Text style={s.badge}>PROCESS &amp; CONTROL GAPS</Text>
        </View>
        <Text style={s.actionTitle}>
          Four structural breakdowns drive quoting delays, margin leakage, and commercial audit exposure
        </Text>
      </View>

      <View style={s.body}>
        <View style={s.grid2x2}>
          <View style={s.quadCard}>
            <View>
              <Text style={s.quadNum}>Breakdown 01  •  Intake</Text>
              <Text style={s.quadTitle}>Unstructured Email Specifications</Text>
              <Text style={s.quadBody}>
                Customer RFQ parameters (part names, EN8D/20MnCr5 grades, blank weights, lakh volumes, and deadlines) arrive as free-text emails. Estimators manually re-key data, introducing transcription errors and rework loops.
              </Text>
            </View>
            <Text style={s.quadImpact}>IMPACT: Slow RFQ triage &amp; manual data-entry defects</Text>
          </View>

          <View style={s.quadCard}>
            <View>
              <Text style={s.quadNum}>Breakdown 02  •  Master Data</Text>
              <Text style={s.quadTitle}>Fragmented Rate Spreadsheets</Text>
              <Text style={s.quadBody}>
                Steel, forging scrap, machine-hour, and overhead rates live in emailed Excel attachments with no effective-date versioning. Estimators silently reuse stale rates with zero historical traceability.
              </Text>
            </View>
            <Text style={s.quadImpact}>IMPACT: Unexplained margin drift &amp; contract disputes</Text>
          </View>

          <View style={s.quadCard}>
            <View>
              <Text style={s.quadNum}>Breakdown 03  •  Calculation</Text>
              <Text style={s.quadTitle}>Formula Tampering &amp; Rounding Drift</Text>
              <Text style={s.quadBody}>
                Broken Excel formulas, binary floating-point rounding discrepancies, and ad-hoc markup-vs-margin confusion distort unit prices across 50%, 100%, and 200% annual volume tiers.
              </Text>
            </View>
            <Text style={s.quadImpact}>IMPACT: Underquoting profit loss or lost OEM bids</Text>
          </View>

          <View style={s.quadCard}>
            <View>
              <Text style={s.quadNum}>Breakdown 04  •  Governance</Text>
              <Text style={s.quadTitle}>Missing Executive Approval Trail</Text>
              <Text style={s.quadBody}>
                Bids exceeding INR 25 Lakhs can leave the plant without mandatory Sales Head sign-off, written rejection rationale, or frozen snapshots linking the dispatched PDF to exact rate cards.
              </Text>
            </View>
            <Text style={s.quadImpact}>IMPACT: Unapproved commercial exposure &amp; failed audits</Text>
          </View>
        </View>
      </View>

      <Footer slide={2} />
    </Page>

    {/* SLIDE 3 */}
    <Page size={[960, 540]} style={s.page}>
      <View style={s.header}>
        <View style={s.kickerRow}>
          <Text style={s.kicker}>03  •  Target Operating Model &amp; Governance Controls</Text>
          <Text style={s.badge}>QUOTE-TO-APPROVAL ARCHITECTURE</Text>
        </View>
        <Text style={s.actionTitle}>
          A governed quote-to-approval operating model eliminates manual handoffs and enforces margin controls
        </Text>
      </View>

      <View style={s.body}>
        <View style={s.flowRow}>
          <View style={s.flowStep}>
            <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", color: "#FBBF24" }}>STAGE 1</Text>
            <Text style={{ fontSize: 11.5, fontFamily: "Helvetica-Bold", color: "#FFFFFF", marginTop: 4 }}>Email RFQ Intake</Text>
            <Text style={{ fontSize: 8.5, color: "#CBD5E1", lineHeight: 1.35 }}>
              Paste raw OEM inquiry email or create RFQ scope linked to customer SLA date.
            </Text>
          </View>
          <View style={s.flowArrow}><Text style={s.flowArrowText}>&gt;</Text></View>
          <View style={s.flowStep}>
            <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", color: "#FBBF24" }}>STAGE 2</Text>
            <Text style={{ fontSize: 11.5, fontFamily: "Helvetica-Bold", color: "#FFFFFF", marginTop: 4 }}>Human-Verified Extraction</Text>
            <Text style={{ fontSize: 8.5, color: "#CBD5E1", lineHeight: 1.35 }}>
              AI/regex extracts specs with verbatim quotes. Estimator explicitly accepts each field.
            </Text>
          </View>
          <View style={s.flowArrow}><Text style={s.flowArrowText}>&gt;</Text></View>
          <View style={s.flowStep}>
            <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", color: "#FBBF24" }}>STAGE 3</Text>
            <Text style={{ fontSize: 11.5, fontFamily: "Helvetica-Bold", color: "#FFFFFF", marginTop: 4 }}>Deterministic Costing</Text>
            <Text style={{ fontSize: 8.5, color: "#CBD5E1", lineHeight: 1.35 }}>
              3-tier pricing using decimal.js (40-digit), scrap credits, setup &amp; tooling amortization.
            </Text>
          </View>
          <View style={s.flowArrow}><Text style={s.flowArrowText}>&gt;</Text></View>
          <View style={s.flowStepAccent}>
            <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", color: "#0F172A" }}>STAGE 4 • GATE</Text>
            <Text style={{ fontSize: 11.5, fontFamily: "Helvetica-Bold", color: "#0F172A", marginTop: 4 }}>Tiered Approval</Text>
            <Text style={{ fontSize: 8.5, color: "#1E293B", lineHeight: 1.35 }}>
              &lt;= INR 25L: Auto-seal. &gt; INR 25L: Mandatory Sales Head approval or rationale.
            </Text>
          </View>
          <View style={s.flowArrow}><Text style={s.flowArrowText}>&gt;</Text></View>
          <View style={s.flowStep}>
            <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", color: "#34D399" }}>STAGE 5</Text>
            <Text style={{ fontSize: 11.5, fontFamily: "Helvetica-Bold", color: "#FFFFFF", marginTop: 4 }}>Sealed GST PDF</Text>
            <Text style={{ fontSize: 8.5, color: "#CBD5E1", lineHeight: 1.35 }}>
              Immutable DB snapshot renders formal commercial PDF with zero live-rate drift.
            </Text>
          </View>
        </View>

        <View style={s.pillarRow}>
          <View style={s.pillarCard}>
            <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", color: PALETTE.emeraldDark, letterSpacing: 0.8, textTransform: "uppercase" }}>
              Control Pillar 1 • Data Integrity
            </Text>
            <Text style={{ fontSize: 12.5, fontFamily: "Helvetica-Bold", color: PALETTE.navy, marginTop: 5 }}>
              Append-Only Rate Versioning
            </Text>
            <Text style={{ fontSize: 9.5, color: PALETTE.slate, marginTop: 6, lineHeight: 1.4 }}>
              PostgreSQL triggers reject UPDATE and DELETE on material, machine, and overhead rate tables. Rate changes require a new effective_from row, preserving complete historical price reproducibility.
            </Text>
          </View>

          <View style={s.pillarCard}>
            <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", color: PALETTE.emeraldDark, letterSpacing: 0.8, textTransform: "uppercase" }}>
              Control Pillar 2 • Segregation of Duties
            </Text>
            <Text style={{ fontSize: 12.5, fontFamily: "Helvetica-Bold", color: PALETTE.navy, marginTop: 5 }}>
              Role-Based Governance (RBAC)
            </Text>
            <Text style={{ fontSize: 9.5, color: PALETTE.slate, marginTop: 6, lineHeight: 1.4 }}>
              Strict server-side DB role re-verification separates Estimator (intake, routing, costing) from Sales Head (rate publishing, &gt;INR 25L approvals, official PDF export, Won/Lost closure).
            </Text>
          </View>

          <View style={s.pillarCard}>
            <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", color: PALETTE.emeraldDark, letterSpacing: 0.8, textTransform: "uppercase" }}>
              Control Pillar 3 • Auditability
            </Text>
            <Text style={{ fontSize: 12.5, fontFamily: "Helvetica-Bold", color: PALETTE.navy, marginTop: 5 }}>
              Immutable Snapshot &amp; Concurrency
            </Text>
            <Text style={{ fontSize: 9.5, color: PALETTE.slate, marginTop: 6, lineHeight: 1.4 }}>
              Optimistic locking (quotes.version) stops lost updates during parallel edits. Once approved, quote_snapshots are permanently frozen by DB trigger with every action recorded in audit_log.
            </Text>
          </View>
        </View>
      </View>

      <Footer slide={3} />
    </Page>

    {/* SLIDE 4 */}
    <Page size={[960, 540]} style={s.page}>
      <View style={s.header}>
        <View style={s.kickerRow}>
          <Text style={s.kicker}>04  •  Risk Mitigation &amp; Responsible AI Design</Text>
          <Text style={s.badge}>ZERO AI IN FINANCIAL MATH</Text>
        </View>
        <Text style={s.actionTitle}>
          Isolating AI strictly to email intake protects financial precision while capturing automation speed
        </Text>
      </View>

      <View style={s.body}>
        <View style={s.twoCol}>
          <View style={[s.guardrailCard, { backgroundColor: PALETTE.emeraldSoft, borderColor: "#A7F3D0" }]}>
            <Text style={{ fontSize: 9, fontFamily: "Helvetica-Bold", color: PALETTE.emeraldDark, letterSpacing: 1, textTransform: "uppercase" }}>
              WHERE AI IS USED  •  LOW-RISK ACCELERATION
            </Text>
            <Text style={{ fontSize: 15, fontFamily: "Helvetica-Bold", color: PALETTE.navy, marginTop: 6 }}>
              Unstructured Email RFQ Intake
            </Text>
            <View style={{ marginTop: 14, gap: 10 }}>
              <Text style={{ fontSize: 10, color: PALETTE.slate, lineHeight: 1.45 }}>
                • Extracts part name, material grade, gross weight, annual volume, and deadline via Claude 3.5 Sonnet with Zod schema validation.
              </Text>
              <Text style={{ fontSize: 10, color: PALETTE.slate, lineHeight: 1.45 }}>
                • Source-quote grounding check rejects any suggestion whose verbatim substring does not exist in the raw email text.
              </Text>
              <Text style={{ fontSize: 10, color: PALETTE.slate, lineHeight: 1.45 }}>
                • Human-in-the-loop gate: every value stays in pending status until an Estimator explicitly clicks Accept or Reject.
              </Text>
              <Text style={{ fontSize: 10, color: PALETTE.slate, lineHeight: 1.45 }}>
                • Resilience fallback: if API key is missing, cap exceeded (20/day), or Claude times out, deterministic regex parsing keeps intake online.
              </Text>
            </View>
          </View>

          <View style={[s.guardrailCard, { backgroundColor: PALETTE.surface, borderColor: PALETTE.border }]}>
            <Text style={{ fontSize: 9, fontFamily: "Helvetica-Bold", color: PALETTE.redDark, letterSpacing: 1, textTransform: "uppercase" }}>
              WHERE AI IS BANNED  •  ZERO-ERROR CORE
            </Text>
            <Text style={{ fontSize: 15, fontFamily: "Helvetica-Bold", color: PALETTE.navy, marginTop: 6 }}>
              Financial Costing, Approvals &amp; PDFs
            </Text>
            <View style={{ marginTop: 14, gap: 10 }}>
              <Text style={{ fontSize: 10, color: PALETTE.slate, lineHeight: 1.45 }}>
                • All material, scrap recovery, machining, setup, overhead, tooling amortization, packing, freight, and GST math runs in decimal.js (40-digit precision, half-up rounding).
              </Text>
              <Text style={{ fontSize: 10, color: PALETTE.slate, lineHeight: 1.45 }}>
                • Commercial margin formula strictly enforced: Price = Cost / (1 - Margin) — eliminates silent markup/margin confusion.
              </Text>
              <Text style={{ fontSize: 10, color: PALETTE.slate, lineHeight: 1.45 }}>
                • Historical quote benchmarking (1,358 validated records) uses deterministic SQL and similarity scoring — zero hallucinated prices.
              </Text>
              <Text style={{ fontSize: 10, color: PALETTE.slate, lineHeight: 1.45 }}>
                • Verified by 143+ automated Vitest unit, integration, and live PostgreSQL trigger tests in GitHub Actions CI.
              </Text>
            </View>
          </View>
        </View>

        <View style={s.opsStrip}>
          <View>
            <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", color: "#FBBF24", letterSpacing: 0.8 }}>
              OPERATIONAL READINESS &amp; ENTERPRISE OBSERVABILITY
            </Text>
            <Text style={{ fontSize: 9.5, color: "#E2E8F0", marginTop: 3 }}>
              Multi-stage Docker + Compose stack  •  /diagnostics Console (live pg_trigger introspection)  •  Structured JSON logs w/ PII redaction  •  Incident RUNBOOK.md
            </Text>
          </View>
          <Text style={{ fontSize: 9, fontFamily: "Helvetica-Bold", color: "#34D399" }}>
            CI VERIFIED
          </Text>
        </View>
      </View>

      <Footer slide={4} />
    </Page>

    {/* SLIDE 5 */}
    <Page size={[960, 540]} style={s.page}>
      <View style={s.header}>
        <View style={s.kickerRow}>
          <Text style={s.kicker}>05  •  Quantified Business Impact &amp; Rollout Roadmap</Text>
          <Text style={s.badge}>VALUE REALIZATION</Text>
        </View>
        <Text style={s.actionTitle}>
          Transformation cuts turnaround by 55%, boosts estimator capacity 3x, and protects INR 1.27 Cr/year
        </Text>
      </View>

      <View style={s.body}>
        <View style={s.table}>
          <View style={s.tableHeader}>
            <Text style={{ flex: 1.4 }}>Commercial KPI</Text>
            <Text style={{ flex: 1 }}>Legacy Excel Process</Text>
            <Text style={{ flex: 1.1 }}>New Governed Platform</Text>
            <Text style={{ flex: 1.1 }}>Business Impact</Text>
          </View>

          {[
            ["Quote Turnaround Time", "9 business days", "4 business days", "-55%  (Meets OEM SLA)", false],
            ["Estimator Effort / Part", "2.5 hours / part", "< 45 minutes / part", "-70%  (3x throughput)", true],
            ["High-Value Bid Governance", "Ad-hoc / unchecked", "100% > INR 25L gated", "Zero unapproved exposure", false],
            ["Rate Master Auditability", "Static emailed files", "Append-only DB triggers", "100% price traceability", true],
            ["Control Verification", "Manual spot checks", "143+ automated CI tests", "Audit-ready from Day 1", false],
          ].map(([kpi, before, after, impact, alt]) => (
            <View
              key={String(kpi)}
              style={[s.tableRow, { backgroundColor: alt ? PALETTE.surface : PALETTE.white }]}
            >
              <Text style={{ flex: 1.4, fontFamily: "Helvetica-Bold", color: PALETTE.navy }}>{kpi}</Text>
              <Text style={{ flex: 1, color: PALETTE.muted }}>{before}</Text>
              <Text style={{ flex: 1.1, fontFamily: "Helvetica-Bold", color: PALETTE.navy }}>{after}</Text>
              <Text style={{ flex: 1.1, fontFamily: "Helvetica-Bold", color: PALETTE.emeraldDark }}>{impact}</Text>
            </View>
          ))}
        </View>

        <Text style={{ fontSize: 9, fontFamily: "Helvetica-Bold", color: PALETTE.slate, letterSpacing: 1, textTransform: "uppercase", marginBottom: 10 }}>
          6-Week Phased Deployment &amp; Change-Management Roadmap
        </Text>
        <View style={s.roadmapRow}>
          <View style={s.phaseCard}>
            <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", color: PALETTE.amberDark }}>
              PHASE 1  •  WEEKS 1-2
            </Text>
            <Text style={{ fontSize: 12, fontFamily: "Helvetica-Bold", color: PALETTE.navy, marginTop: 4 }}>
              Data Migration &amp; Seeding
            </Text>
            <Text style={{ fontSize: 9, color: PALETTE.slate, marginTop: 5, lineHeight: 1.4 }}>
              Import historical quotes (1,358 clean rows validated via CSV/Excel importer) and establish baseline append-only material, machine, and overhead rate masters.
            </Text>
          </View>

          <View style={s.phaseCard}>
            <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", color: PALETTE.amberDark }}>
              PHASE 2  •  WEEKS 3-4
            </Text>
            <Text style={{ fontSize: 12, fontFamily: "Helvetica-Bold", color: PALETTE.navy, marginTop: 4 }}>
              Parallel Run &amp; Calibration
            </Text>
            <Text style={{ fontSize: 9, color: PALETTE.slate, marginTop: 5, lineHeight: 1.4 }}>
              Dual-run active Tata/Bajaj RFQs alongside Excel to reconcile costing deltas to the paisa, train estimators on AI intake verification, and tune Sales Head SLAs.
            </Text>
          </View>

          <View style={s.phaseCard}>
            <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", color: PALETTE.amberDark }}>
              PHASE 3  •  WEEKS 5-6
            </Text>
            <Text style={{ fontSize: 12, fontFamily: "Helvetica-Bold", color: PALETTE.navy, marginTop: 4 }}>
              Full Cutover &amp; Telemetry
            </Text>
            <Text style={{ fontSize: 9, color: PALETTE.slate, marginTop: 5, lineHeight: 1.4 }}>
              Retire legacy Excel sheets, enforce /api/health &amp; /diagnostics monitoring with RUNBOOK.md, and track monthly win-loss margin analytics across OEM accounts.
            </Text>
          </View>
        </View>
      </View>

      <Footer slide={5} />
    </Page>
  </Document>
);

async function main() {
  const outDir = path.resolve(process.cwd(), "docs");
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "Prayush_Sinha_RFQ_Transformation_Case_Study.pdf");
  const instance = pdf(<CaseStudyDeck />);
  const blob = await instance.toBlob();
  const buffer = Buffer.from(await blob.arrayBuffer());
  fs.writeFileSync(outPath, buffer);
  console.log(`Generated ${outPath} (${buffer.length} bytes)`);
}

const isDirectRun =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  process.argv[1]?.includes("gen-case-study-pdf");

if (isDirectRun) {
  main().catch((err) => {
    console.error("Failed to generate case study PDF:", err);
    process.exit(1);
  });
}
