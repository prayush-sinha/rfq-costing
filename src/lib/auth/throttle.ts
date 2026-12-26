import { and, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { loginAttempts } from "@/db/schema";

export const cleanEmail = (email: string): string => email.trim().toLowerCase();

const SAFE_IP_PATTERN = /^[a-fA-F0-9.:]{1,64}$/;

export function getClientIp(request?: Request): string {
  if (!request) return "127.0.0.1";
  const realIp =
    request.headers.get("x-real-ip") ||
    request.headers.get("cf-connecting-ip");
  if (realIp && realIp.trim()) {
    const candidate = realIp.trim();
    return SAFE_IP_PATTERN.test(candidate) ? candidate : "127.0.0.1";
  }
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    // Take the rightmost hop (closest trusted proxy) to prevent client-injected spoofing
    const hops = forwardedFor.split(",").map((s) => s.trim()).filter(Boolean);
    if (hops.length > 0) {
      const candidate = hops[hops.length - 1];
      return SAFE_IP_PATTERN.test(candidate) ? candidate : "127.0.0.1";
    }
  }
  return "127.0.0.1";
}

/**
 * Checks whether the given email and IP pair is locked out due to
 * 5 or more failed login attempts within the last 15 minutes.
 */
export async function isLockedOut(
  email: string,
  ip: string,
  now: Date = new Date()
): Promise<boolean> {
  const cleaned = cleanEmail(email);
  const windowStart = new Date(now.getTime() - 15 * 60 * 1000);

  const res = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(loginAttempts)
    .where(
      and(
        eq(loginAttempts.email, cleaned),
        eq(loginAttempts.ip, ip),
        gt(loginAttempts.at, windowStart)
      )
    );

  const count = res[0]?.count ?? 0;
  return count >= 5;
}

/**
 * Records a failed login attempt for the given email and IP address.
 */
export async function recordFailure(
  email: string,
  ip: string,
  now: Date = new Date()
): Promise<void> {
  const cleaned = cleanEmail(email);
  await db.insert(loginAttempts).values({
    email: cleaned,
    ip,
    at: now,
  });
}
