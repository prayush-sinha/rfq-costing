import { describe, it, expect, vi, afterEach } from "vitest";
import { logger, redactMeta, createRequestId } from "./logger";

describe("structured logger", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("emits valid single-line JSON with standard fields for info/warn/error", () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    logger.info("quote saved", { route: "quotes.save", durationMs: 12.5, quoteId: 7 });
    logger.warn("optimistic lock conflict", { route: "quotes.save", status: 409 });
    logger.error("database unreachable", { route: "/api/health" });

    expect(logSpy).toHaveBeenCalledTimes(1);
    const infoEntry = JSON.parse(logSpy.mock.calls[0][0] as string);
    expect(infoEntry.level).toBe("info");
    expect(infoEntry.service).toBe("rfq-costing");
    expect(infoEntry.msg).toBe("quote saved");
    expect(infoEntry.route).toBe("quotes.save");
    expect(infoEntry.durationMs).toBe(12.5);
    expect(infoEntry.quoteId).toBe(7);
    expect(typeof infoEntry.ts).toBe("string");

    const warnEntry = JSON.parse(warnSpy.mock.calls[0][0] as string);
    expect(warnEntry.level).toBe("warn");
    expect(warnEntry.status).toBe(409);

    const errEntry = JSON.parse(errSpy.mock.calls[0][0] as string);
    expect(errEntry.level).toBe("error");
    expect(errEntry.route).toBe("/api/health");
  });

  it("recursively redacts sensitive keys without mutating the source object", () => {
    const input = {
      user: "estimator@companya.in",
      password: "super-secret-password",
      nested: {
        apiKey: "sk-ant-123",
        api_key: "sk-456",
        authHeader: "ok",
        authorization: "Bearer xyz",
        emailText: "Confidential RFQ body",
        cookie: "session=abc",
        secret: "shh",
        items: [{ token: "tok_999", label: "keep-me" }],
      },
    };

    const redacted = redactMeta(input);

    expect(redacted.user).toBe("estimator@companya.in");
    expect(redacted.password).toBe("[REDACTED]");
    const nested = redacted.nested as Record<string, unknown>;
    expect(nested.apiKey).toBe("[REDACTED]");
    expect(nested.api_key).toBe("[REDACTED]");
    expect(nested.authHeader).toBe("ok");
    expect(nested.authorization).toBe("[REDACTED]");
    expect(nested.emailText).toBe("[REDACTED]");
    expect(nested.cookie).toBe("[REDACTED]");
    expect(nested.secret).toBe("[REDACTED]");
    expect((nested.items as Record<string, unknown>[])[0].token).toBe("[REDACTED]");
    expect((nested.items as Record<string, unknown>[])[0].label).toBe("keep-me");

    // Ensure source object was not mutated
    expect(input.password).toBe("super-secret-password");
    expect(input.nested.apiKey).toBe("sk-ant-123");
    expect(input.nested.items[0].token).toBe("tok_999");
  });

  it("handles circular references and Error instances safely", () => {
    const circular: Record<string, unknown> = { ok: true, err: new Error("boom") };
    circular.self = circular;

    const result = redactMeta(circular);
    expect(result.self).toBe("[CIRCULAR]");
    expect(result.err).toEqual({ name: "Error", message: "boom" });
  });

  it("generates non-empty unique request IDs", () => {
    const a = createRequestId();
    const b = createRequestId();
    expect(a.length).toBeGreaterThan(8);
    expect(a).not.toBe(b);
  });
});
