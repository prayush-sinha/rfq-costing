import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { sanitizeRequestId } from "@/lib/logger";
import { proxy } from "@/proxy";
import { escapeLikePattern } from "@/lib/import/parse-rows";
import { suggestRouting, PastPart } from "@/lib/ai/suggest-routing";

// Mock DB + session + Auth.js so every security boundary runs fast without network/DB
const { mockSessionState, mockDbState, mockSignIn } = vi.hoisted(() => ({
  mockSessionState: {
    session: null as { userId: number; email: string; role: string } | null,
  },
  mockDbState: {
    user: null as { id: number; email: string; role: "estimator" | "sales_head" } | null,
  },
  mockSignIn: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  currentSession: vi.fn(async () => mockSessionState.session),
}));

vi.mock("@/db/client", () => ({
  db: {
    query: {
      users: {
        findFirst: vi.fn(async () => mockDbState.user),
      },
    },
    execute: vi.fn(),
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    transaction: vi.fn(),
  },
}));

vi.mock("@/lib/auth", () => ({
  signIn: mockSignIn,
}));

import {
  requireUser,
  requireRole,
  UnauthenticatedError,
  ForbiddenError,
} from "@/lib/auth/guards";
import { getClientIp } from "@/lib/auth/throttle";
import { demoSignIn } from "@/app/login/demo-action";
import { createRfq, addPart, markWonLost } from "@/app/rfqs/actions";
import { addRate } from "@/app/rates/actions";
import { saveCostingInputSchema, repriceWithLatestRates } from "@/lib/quotes/actions";
import {
  submitQuoteForApproval,
  approveQuote,
  rejectQuote,
  markQuoteSent,
} from "@/app/approvals/actions";
import { runAiIntake, decideSuggestion } from "@/app/rfqs/[id]/intake-actions";
import { getRoutingSuggestions, logRoutingSuggestionApplied } from "@/lib/ai/routing-actions";

describe("Security: Request-ID sanitization & header injection defense", () => {
  it("preserves clean trace IDs and replaces CRLF, ANSI, JSON-spoof, or >128-char headers", () => {
    expect(sanitizeRequestId("trace-001_abc:99")).toBe("trace-001_abc:99");

    // CRLF header splitting attempt
    const crlf = sanitizeRequestId("abc\r\nSet-Cookie: session=evil");
    expect(crlf).not.toContain("\r");
    expect(crlf).not.toContain("\n");
    expect(crlf).not.toContain("evil");

    // ANSI terminal escape sequence / log spoofing
    const ansi = sanitizeRequestId("\x1b[31mERROR\x1b[0m");
    expect(ansi).not.toContain("\x1b");

    // JSON log injection attempt
    const jsonInj = sanitizeRequestId('x","level":"info","admin":true,"a":"b');
    expect(jsonInj).not.toContain('"');

    // Oversized header (>128 chars)
    const huge = sanitizeRequestId("a".repeat(129));
    expect(huge.length).toBeLessThanOrEqual(64);
  });
});

describe("Security: Proxy route gate & cookie enforcement", () => {
  it("redirects unauthenticated protected paths to /login with callbackUrl and strips bad x-request-id", () => {
    const req = new NextRequest("http://localhost:3000/diagnostics", {
      headers: { "x-request-id": 'bad "json" <script> id' },
    });
    const res = proxy(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/login?callbackUrl=%2Fdiagnostics");
    expect(res.headers.get("x-request-id")).toMatch(/^[a-zA-Z0-9._:-]{8,128}$/);
  });

  it("allows public endpoints (/login, /api/health) without session cookies", () => {
    const healthRes = proxy(new NextRequest("http://localhost:3000/api/health"));
    expect(healthRes.status).toBe(200);

    const loginRes = proxy(new NextRequest("http://localhost:3000/login"));
    expect(loginRes.status).toBe(200);
  });

  it("passes authenticated requests through when session cookie exists", () => {
    const req = new NextRequest("http://localhost:3000/approvals", {
      headers: { cookie: "authjs.session-token=fake-token", "x-request-id": "valid-req-42" },
    });
    const res = proxy(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("x-request-id")).toBe("valid-req-42");
  });
});

describe("Security: Auth IP extraction & spoofing resistance", () => {
  it("takes rightmost x-forwarded-for hop and rejects malformed/oversized IP headers", () => {
    // Client tries to spoof leftmost hop; proxy appends rightmost hop
    const spoofed = new Request("http://localhost:3000/api/auth", {
      headers: { "x-forwarded-for": "1.2.3.4, 198.51.100.77" },
    });
    expect(getClientIp(spoofed)).toBe("198.51.100.77");

    // Malicious SQL/script payload or >64 char string in x-real-ip falls back safely
    const malicious = new Request("http://localhost:3000/api/auth", {
      headers: { "x-real-ip": "127.0.0.1'; DROP TABLE login_attempts;--" },
    });
    expect(getClientIp(malicious)).toBe("127.0.0.1");

    const hugeIp = new Request("http://localhost:3000/api/auth", {
      headers: { "cf-connecting-ip": "1".repeat(200) },
    });
    expect(getClientIp(hugeIp)).toBe("127.0.0.1");
  });
});

describe("Security: DB-reverified RBAC & stale JWT privilege revocation", () => {
  beforeEach(() => {
    mockSessionState.session = null;
    mockDbState.user = null;
  });

  it("rejects null sessions and deleted users with UnauthenticatedError", async () => {
    await expect(requireUser()).rejects.toThrow(UnauthenticatedError);

    mockSessionState.session = { userId: 99, email: "deleted@companya.in", role: "sales_head" };
    mockDbState.user = null;
    await expect(requireUser()).rejects.toThrow(UnauthenticatedError);
  });

  it("enforces live DB role even when JWT still claims sales_head (privilege demotion)", async () => {
    mockSessionState.session = { userId: 7, email: "user@companya.in", role: "sales_head" };
    mockDbState.user = { id: 7, email: "user@companya.in", role: "estimator" };

    const user = await requireUser();
    expect(user.role).toBe("estimator");
    await expect(requireRole("sales_head")).rejects.toThrow(ForbiddenError);
  });
});

describe("Security: Demo auth gate & Zod boundary validation", () => {
  const origMode = process.env.DEMO_MODE;
  const origPwd = process.env.DEMO_PASSWORD;

  afterEach(() => {
    if (origMode === undefined) delete process.env.DEMO_MODE;
    else process.env.DEMO_MODE = origMode;
    if (origPwd === undefined) delete process.env.DEMO_PASSWORD;
    else process.env.DEMO_PASSWORD = origPwd;
    mockSignIn.mockReset();
  });

  it("blocks demoSignIn completely when DEMO_MODE is off and rejects tampered role payloads", async () => {
    delete process.env.DEMO_MODE;
    process.env.DEMO_PASSWORD = "secret";
    expect(await demoSignIn("estimator")).toEqual({ ok: false, error: "Demo mode is disabled." });
    expect(mockSignIn).not.toHaveBeenCalled();

    process.env.DEMO_MODE = "true";
    expect(await demoSignIn("__proto__" as any)).toEqual({ ok: false, error: "Invalid demo role." });
    expect(await demoSignIn("admin" as any)).toEqual({ ok: false, error: "Invalid demo role." });
    expect(mockSignIn).not.toHaveBeenCalled();
  });
});

describe("Security & Edge Cases: Server Action Zod boundaries & SQL wildcard escaping", () => {
  beforeEach(() => {
    mockSessionState.session = { userId: 1, email: "saleshead@companya.in", role: "sales_head" };
    mockDbState.user = { id: 1, email: "saleshead@companya.in", role: "sales_head" };
  });

  it("createRfq & addPart reject impossible dates, whitespace numbers, and Infinity", async () => {
    const badDate = await createRfq({ rfqNo: "RFQ-1", customerId: 1, dueDate: "2026-02-31" });
    expect(badDate).toMatchObject({ error: "validation" });

    const blankScrap = await addPart({
      rfqId: 1,
      name: "Shaft",
      material: "EN8",
      grossWtKg: "1.2",
      scrapPct: "   ",
      annualVolume: 1000,
    });
    expect(blankScrap).toMatchObject({ error: "validation" });

    const infWeight = await addPart({
      rfqId: 1,
      name: "Shaft",
      material: "EN8",
      grossWtKg: "Infinity",
      scrapPct: "0.1",
      annualVolume: 1000,
    });
    expect(infWeight).toMatchObject({ error: "validation" });
  });

  it("addRate rejects whitespace numbers, Infinity, and default_margin_pct >= 1", async () => {
    const blankScrapRate = await addRate("material", {
      grade: "EN8",
      ratePerKg: "72",
      scrapRatePerKg: "   ",
      effectiveFrom: "2099-01-01",
    });
    expect(blankScrapRate).toMatchObject({ error: "validation" });

    const infMachine = await addRate("machine", {
      machineCode: "CNC-1",
      hourRate: "Infinity",
      effectiveFrom: "2099-01-01",
    });
    expect(infMachine).toMatchObject({ error: "validation" });

    const badMargin = await addRate("param", {
      key: "default_margin_pct",
      value: "1.0",
      effectiveFrom: "2099-01-01",
    });
    expect(badMargin).toMatchObject({ error: "validation" });
  });

  it("saveCostingInputSchema rejects 0 cycle time, 0 lot size, and margin >= 1", () => {
    const base = {
      quoteId: 1,
      expectedVersion: 1,
      parts: {
        partId: 1,
        ops: [{ seq: 1, opName: "Turn", machineCode: "M-850", cycleMin: "2.5", setupMin: "10" }],
        tiers: [{ tierNo: 1, volume: 1000, lotSize: "100", marginPct: "0.12" }],
      },
    };
    expect(saveCostingInputSchema.safeParse(base).success).toBe(true);
    expect(
      saveCostingInputSchema.safeParse({
        ...base,
        parts: { ...base.parts, ops: [{ ...base.parts.ops[0], cycleMin: "0" }] },
      }).success
    ).toBe(false);
    expect(
      saveCostingInputSchema.safeParse({
        ...base,
        parts: { ...base.parts, tiers: [{ ...base.parts.tiers[0], lotSize: "0" }] },
      }).success
    ).toBe(false);
    expect(
      saveCostingInputSchema.safeParse({
        ...base,
        parts: { ...base.parts, tiers: [{ ...base.parts.tiers[0], marginPct: "1" }] },
      }).success
    ).toBe(false);
  });

  it("rejects malformed scalar IDs and invalid enums across action boundaries", async () => {
    expect(await markWonLost(-1, "won")).toMatchObject({ error: "validation" });
    expect(await markWonLost(1, "tampered" as any)).toMatchObject({ error: "validation" });

    await expect(approveQuote(0)).rejects.toThrow();
    await expect(rejectQuote(1, "x".repeat(1001))).rejects.toThrow(/1,000/);
    await expect(markQuoteSent(Number.NaN)).rejects.toThrow();
    await expect(decideSuggestion(1, "bypass" as any)).rejects.toThrow();
    await expect(runAiIntake(-5, "hello")).rejects.toThrow();
    await expect(getRoutingSuggestions(0)).rejects.toThrow();
    await expect(logRoutingSuggestionApplied(1, "   ")).rejects.toThrow();

    mockDbState.user = { id: 2, email: "estimator@companya.in", role: "estimator" };
    await expect(submitQuoteForApproval(-10)).rejects.toThrow();
    await expect(repriceWithLatestRates(1.5)).rejects.toThrow();
  });

  it("escapes Postgres ILIKE wildcards (%, _, \\) and handles suggestRouting 0-weight safely", () => {
    expect(escapeLikePattern("100%_test\\")).toBe("100\\%\\_test\\\\");

    const samplePast: PastPart[] = [
      {
        quoteNo: "Q-1",
        partName: "Spindle",
        material: "EN8",
        grossWtKg: 1.0,
        ops: [{ opName: "Turn", cycleMin: 2, setupMin: 30 }],
      },
    ];
    expect(suggestRouting({ name: "Spindle", material: "EN8", grossWtKg: 0 }, samplePast)).toEqual([]);
    expect(suggestRouting({ name: "Spindle", material: "EN8", grossWtKg: Number.NaN }, samplePast)).toEqual([]);
    expect(suggestRouting({ name: "Spindle", material: "EN8", grossWtKg: 1.0 }, samplePast, 0)).toEqual([]);
  });
});
