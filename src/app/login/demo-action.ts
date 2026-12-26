"use server";

import { signIn } from "@/lib/auth";
import { DEMO_ACCOUNTS, DemoRole, isDemoModeEnabled } from "@/lib/auth/demo";
import { logger } from "@/lib/logger";

export interface DemoSignInResult {
  ok: boolean;
  redirectTo?: string;
  error?: string;
}

export async function demoSignIn(role: DemoRole): Promise<DemoSignInResult> {
  if (!isDemoModeEnabled()) {
    return { ok: false, error: "Demo mode is disabled." };
  }

  const account = DEMO_ACCOUNTS[role];
  if (!account) {
    return { ok: false, error: "Invalid demo role." };
  }

  try {
    await signIn("credentials", {
      email: account.email,
      password: process.env.DEMO_PASSWORD!,
      redirect: false,
    });

    logger.info("demo session created", { route: "auth.demoSignIn", role });
    return {
      ok: true,
      redirectTo: role === "sales_head" ? "/approvals" : "/rfqs",
    };
  } catch (err) {
    logger.warn("demo sign-in failed", {
      route: "auth.demoSignIn",
      role,
      err: err instanceof Error ? err.message : String(err),
    });
    return {
      ok: false,
      error: "Unable to sign in to demo account. Ensure demo users are seeded.",
    };
  }
}
