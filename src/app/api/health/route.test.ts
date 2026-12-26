import { describe, it, expect, vi, afterEach } from "vitest";
import { db } from "@/db/client";
import { GET } from "./route";

describe("health", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns structured healthy payload with latency and uptime when database answers", async () => {
    const res = await GET(new Request("http://localhost:3000/api/health", {
      headers: { "x-request-id": "health-req-1" },
    }));
    expect(res.status).toBe(200);
    expect(res.headers.get("x-request-id")).toBe("health-req-1");
    expect(res.headers.get("Cache-Control")).toBe("no-store, max-age=0");

    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.status).toBe("healthy");
    expect(body.service).toBe("rfq-costing");
    expect(body.requestId).toBe("health-req-1");
    expect(body.checks.database.status).toBe("up");
    expect(typeof body.dbLatencyMs).toBe("number");
    expect(typeof body.uptimeSeconds).toBe("number");
    expect(["claude", "regex_fallback"]).toContain(body.checks.aiExtractor.mode);
  });

  it("returns 503 degraded payload when database query fails", async () => {
    vi.spyOn(db, "execute").mockRejectedValueOnce(new Error("DB unreachable"));
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const res = await GET(new Request("http://localhost:3000/api/health"));
    expect(res.status).toBe(503);
    expect(errSpy).toHaveBeenCalledTimes(1);

    const body = await res.json();
    expect(body.ok).toBe(false);
    expect(body.status).toBe("degraded");
    expect(body.checks.database.status).toBe("down");
    expect(typeof body.dbLatencyMs).toBe("number");
    expect(typeof body.requestId).toBe("string");
  });
});
