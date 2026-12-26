import { describe, it, expect, afterEach } from "vitest";
import { isDemoModeEnabled, DEMO_ACCOUNTS } from "./demo";

describe("demo mode gate", () => {
  const origFlag = process.env.NEXT_PUBLIC_DEMO_MODE;
  const origPwd = process.env.DEMO_PASSWORD;

  afterEach(() => {
    if (origFlag === undefined) delete process.env.NEXT_PUBLIC_DEMO_MODE;
    else process.env.NEXT_PUBLIC_DEMO_MODE = origFlag;

    if (origPwd === undefined) delete process.env.DEMO_PASSWORD;
    else process.env.DEMO_PASSWORD = origPwd;
  });

  it("returns false when NEXT_PUBLIC_DEMO_MODE is unset", () => {
    delete process.env.NEXT_PUBLIC_DEMO_MODE;
    process.env.DEMO_PASSWORD = "some-runtime-password";
    expect(isDemoModeEnabled()).toBe(false);
  });

  it("returns false when DEMO_PASSWORD is missing or blank", () => {
    process.env.NEXT_PUBLIC_DEMO_MODE = "true";
    delete process.env.DEMO_PASSWORD;
    expect(isDemoModeEnabled()).toBe(false);

    process.env.DEMO_PASSWORD = "   ";
    expect(isDemoModeEnabled()).toBe(false);
  });

  it("returns true only when both flag is 'true' and DEMO_PASSWORD is set", () => {
    process.env.NEXT_PUBLIC_DEMO_MODE = "true";
    process.env.DEMO_PASSWORD = "some-runtime-password";
    expect(isDemoModeEnabled()).toBe(true);
  });

  it("exposes expected demo role accounts without passwords", () => {
    expect(DEMO_ACCOUNTS.estimator.email).toBe("estimator@companya.in");
    expect(DEMO_ACCOUNTS.sales_head.email).toBe("saleshead@companya.in");
    expect("password" in DEMO_ACCOUNTS.estimator).toBe(false);
    expect("password" in DEMO_ACCOUNTS.sales_head).toBe(false);
  });
});
