"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { demoSignIn } from "./demo-action";
import { DEMO_ACCOUNTS, DemoRole } from "@/lib/auth/demo";

interface LoginFormProps {
  demoEnabled: boolean;
}

const GUARANTEES = [
  {
    badge: "01",
    title: "40-Digit Deterministic Math",
    desc: "decimal.js commercial margin engine with zero AI inside pricing formulas.",
  },
  {
    badge: "02",
    title: "Append-Only Rate Triggers",
    desc: "PostgreSQL engine triggers block silent UPDATE/DELETE on rate masters.",
  },
  {
    badge: "03",
    title: "> ₹25 Lakh Governance Gate",
    desc: "High-value OEM bids automatically route to Sales Head with written rationale.",
  },
  {
    badge: "04",
    title: "Immutable Sealed PDFs",
    desc: "Approved quotations freeze permanently into tamper-proof GST snapshots.",
  },
];

export function LoginForm({ demoEnabled }: LoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawCallback = searchParams.get("callbackUrl");
  const safeCallbackUrl =
    rawCallback &&
    rawCallback.startsWith("/") &&
    !rawCallback.startsWith("//") &&
    !rawCallback.startsWith("/\\") &&
    /^\/[a-zA-Z0-9_\-\/]*$/.test(rawCallback)
      ? rawCallback
      : "/rfqs";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState<DemoRole | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
        callbackUrl: safeCallbackUrl,
      });

      if (res?.error) {
        const isLocked =
          (res as { code?: string })?.code === "locked" ||
          res.error === "locked" ||
          res.error.toLowerCase().includes("locked") ||
          Boolean(res.url && res.url.includes("code=locked"));

        if (isLocked) {
          setError("Too many failed attempts. Account locked for 15 minutes.");
        } else {
          setError("Invalid email or password");
        }
      } else if (res?.ok) {
        router.push(safeCallbackUrl);
        router.refresh();
      }
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoSignIn = async (role: DemoRole) => {
    setError(null);
    setDemoLoading(role);
    try {
      const res = await demoSignIn(role);
      if (res.ok) {
        router.push(res.redirectTo || "/rfqs");
        router.refresh();
      } else {
        setError(res.error || "Demo sign-in failed.");
      }
    } catch {
      setError("Unable to start demo session. Please try again.");
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <div className="w-full max-w-5xl overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl dark:border-zinc-800 dark:bg-zinc-900 grid lg:grid-cols-12">
      {/* Left Industrial Identity Panel */}
      <aside className="relative lg:col-span-5 bg-slate-950 text-zinc-100 p-8 sm:p-10 flex flex-col justify-between bg-industrial-grid overflow-hidden">
        <div className="relative space-y-6">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-amber-500 flex items-center justify-center text-slate-950 font-black text-sm tracking-tighter shadow-sm">
              CA
            </div>
            <div>
              <div className="text-xs font-bold tracking-tight text-white">
                Company A Precision Engineering
              </div>
              <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">
                Chakan MIDC • Pune, India
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-amber-400">
              Enterprise CPQ &amp; Costing
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight">
              Audit-ready quoting for Tier-1 OEM supply chains.
            </h1>
            <p className="text-xs leading-relaxed text-zinc-400">
              Replacing fragile Excel workbooks with deterministic financial controls, versioned rate masters, and governed commercial approvals.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            {GUARANTEES.map((g) => (
              <div
                key={g.badge}
                className="flex items-start gap-3 rounded-lg border border-white/10 bg-white/[0.03] p-3"
              >
                <span className="font-mono text-[10px] font-bold text-amber-400 pt-0.5">
                  {g.badge}
                </span>
                <div>
                  <div className="text-xs font-semibold text-zinc-100">{g.title}</div>
                  <div className="text-[11px] leading-snug text-zinc-400 mt-0.5">{g.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative mt-8 pt-4 border-t border-white/10 flex items-center justify-between text-[10px] font-mono text-zinc-500">
          <span>PostgreSQL 16 + Next.js 16</span>
          <span>153 Automated Tests</span>
        </div>
      </aside>

      {/* Right Authentication Form Panel */}
      <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-center space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Sign in to workspace
          </h2>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            Access your RFQ pipeline, 3-tier costing ledger, rate masters, and governance console.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-xs font-medium text-red-700 border border-red-200 dark:bg-red-950/40 dark:border-red-900/60 dark:text-red-400"
          >
            {error}
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
            >
              Work Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full min-h-[42px] rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 placeholder-zinc-400 focus:border-slate-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:focus:border-amber-500"
              placeholder="name@companya.in"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 block w-full min-h-[42px] rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 placeholder-zinc-400 focus:border-slate-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:focus:border-amber-500"
              placeholder="••••••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading || demoLoading !== null}
            className="w-full min-h-[44px] flex justify-center items-center py-2.5 px-4 rounded-lg shadow-sm text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 dark:bg-amber-600 dark:hover:bg-amber-500 dark:text-white transition-colors"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        {demoEnabled && (
          <div className="pt-5 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-zinc-500">
                1-Click Evaluation Role Access
              </p>
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-mono font-semibold text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900">
                Server-Gated Demo
              </span>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {(["estimator", "sales_head"] as const).map((role) => {
                const info = DEMO_ACCOUNTS[role];
                const isBusy = demoLoading === role;
                return (
                  <button
                    key={role}
                    type="button"
                    disabled={loading || demoLoading !== null}
                    onClick={() => handleDemoSignIn(role)}
                    className="min-h-[64px] text-left p-3 rounded-xl border border-zinc-200 bg-zinc-50/70 hover:bg-zinc-100 hover:border-zinc-300 disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-800/40 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                        {isBusy ? "Signing in..." : `Demo: ${info.label}`}
                      </span>
                      <span className="text-xs text-amber-600 dark:text-amber-400 font-bold">→</span>
                    </div>
                    <div className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-0.5">
                      {info.roleSummary}
                    </div>
                    <div className="text-[10px] font-mono text-zinc-400 mt-1 truncate">
                      {info.email}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
