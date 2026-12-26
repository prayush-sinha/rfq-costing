"use server";

import { z } from "zod";
import { signIn } from "@/lib/auth";
import { DEMO_ACCOUNTS, DemoRole, isDemoModeEnabled } from "@/lib/auth/demo";
import { logger } from "@/lib/logger";

const demoRoleSchema = z.enum(["estimator", "sales_head"]);

export interface DemoSignInResult {
  ok: boolean;
  redirectTo?: string;
  error?: string;
}

export async function demoSignIn(rawRole: DemoRole): Promise<DemoSignInResult> {
  if (!isDemoModeEnabled()) {
    return { ok: false, error: "Demo mode is disabled." };
  }

  const parsed = demoRoleSchema.safeParse(rawRole);
  if (!parsed.success) {
    return { ok: false, error: "Invalid demo role." };
  }

  const role = parsed.data;
  const account = DEMO_ACCOUNTS[role];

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
