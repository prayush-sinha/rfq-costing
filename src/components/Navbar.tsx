"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { demoSignIn } from "@/app/login/demo-action";

interface NavbarProps {
  user?: {
    email: string;
    role: "estimator" | "sales_head";
  };
  demoMode?: boolean;
  pendingApprovalsCount?: number;
}

export function Navbar({ user, demoMode = false, pendingApprovalsCount = 0 }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [switchingRole, setSwitchingRole] = useState(false);
  const [switchError, setSwitchError] = useState<string | null>(null);

  const navLinks = [
    { href: "/rfqs", label: "RFQs" },
    { href: "/rates", label: "Rate Masters" },
    { href: "/approvals", label: "Approvals", badge: pendingApprovalsCount },
    { href: "/quotes", label: "Past Quotes" },
    ...(user?.role === "sales_head"
      ? [{ href: "/diagnostics", label: "System Health", dot: true }]
      : []),
  ];

  const otherRole = user?.role === "sales_head" ? "estimator" : "sales_head";
  const otherRoleLabel = otherRole === "sales_head" ? "Sales Head" : "Estimator";

  const handleSwitchRole = async () => {
    if (!demoMode || !user) return;
    setSwitchingRole(true);
    setSwitchError(null);
    try {
      const res = await demoSignIn(otherRole);
      if (res.ok) {
        if (otherRole === "sales_head" && pathname === "/rfqs") {
          router.push("/approvals");
        } else if (otherRole === "estimator" && pathname.startsWith("/diagnostics")) {
          router.push("/rfqs");
        }
        router.refresh();
      } else {
        setSwitchError(res.error || "Unable to switch demo role.");
      }
    } catch {
      setSwitchError("Unable to switch demo role.");
    } finally {
      setSwitchingRole(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-200 bg-white/95 backdrop-blur dark:bg-zinc-900/95 dark:border-zinc-800">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 gap-4">
        <div className="flex items-center gap-6 min-w-0">
          <Link href="/rfqs" className="flex items-center gap-2.5 shrink-0">
            <div className="h-7 w-7 rounded-md bg-slate-900 flex items-center justify-center text-amber-400 font-black text-xs tracking-tighter dark:bg-amber-500 dark:text-slate-950">
              CA
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                Company A
              </span>
              <span className="text-[10px] text-zinc-500 font-mono tracking-wider uppercase leading-none">
                Chakan • Pune
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Main Navigation">
            {navLinks.map((link) => {
              const active = pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? "bg-slate-900 text-white font-semibold dark:bg-zinc-100 dark:text-zinc-900 shadow-2xs"
                      : "text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800/60"
                  }`}
                >
                  {link.dot && (
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full ${
                        active ? "bg-emerald-400 dark:bg-emerald-600" : "bg-emerald-500"
                      }`}
                    />
                  )}
                  <span>{link.label}</span>
                  {typeof link.badge === "number" && link.badge > 0 && (
                    <span
                      className={`inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-mono font-bold leading-none ${
                        active
                          ? "bg-amber-400 text-slate-950"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                      }`}
                    >
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {demoMode && user && (
            <button
              type="button"
              onClick={handleSwitchRole}
              disabled={switchingRole}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/70 transition-colors"
            >
              <span>⇄</span>
              <span>{switchingRole ? "Switching..." : `Switch to ${otherRoleLabel}`}</span>
            </button>
          )}

          {user && (
            <div className="hidden md:flex items-center gap-2 text-right">
              <div className="flex flex-col">
                <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200 max-w-[160px] truncate">
                  {user.email}
                </span>
                <span className="text-[10px] font-mono capitalize text-zinc-500">
                  {user.role === "sales_head" ? "Sales Head" : "Estimator"}
                </span>
              </div>
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider border ${
                  user.role === "sales_head"
                    ? "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-400 dark:border-purple-800"
                    : "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-800"
                }`}
              >
                {user.role === "sales_head" ? "Head" : "Est"}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            aria-label="Sign out of Company A Costing"
            className="min-h-[34px] rounded-md border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 transition-colors"
          >
            Sign out
          </button>
        </div>
      </div>

      {/* Tablet & Mobile nav bar */}
      <nav
        aria-label="Mobile Navigation"
        className="flex lg:hidden border-t border-zinc-200 dark:border-zinc-800 px-4 py-1.5 gap-1.5 overflow-x-auto"
      >
        {navLinks.map((link) => {
          const active = pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                active
                  ? "bg-slate-900 text-white font-semibold dark:bg-zinc-100 dark:text-zinc-900"
                  : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/60"
              }`}
            >
              {link.dot && (
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${
                    active ? "bg-emerald-400 dark:bg-emerald-600" : "bg-emerald-500"
                  }`}
                />
              )}
              <span>{link.label}</span>
              {typeof link.badge === "number" && link.badge > 0 && (
                <span className="inline-flex items-center justify-center rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-mono font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                  {link.badge}
                </span>
              )}
            </Link>
          );
        })}
        {demoMode && user && (
          <button
            type="button"
            onClick={handleSwitchRole}
            disabled={switchingRole}
            className="min-h-[40px] sm:hidden inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 whitespace-nowrap dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
          >
            ⇄ {switchingRole ? "..." : otherRoleLabel}
          </button>
        )}
      </nav>
      {switchError && (
        <div
          role="alert"
          className="border-t border-red-200 bg-red-50 px-4 py-1.5 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300 flex items-center justify-between"
        >
          <span>{switchError}</span>
          <button
            type="button"
            onClick={() => setSwitchError(null)}
            aria-label="Dismiss role switch error"
            className="ml-2 font-mono text-[11px] hover:underline"
          >
            ✕
          </button>
        </div>
      )}
    </header>
  );
}
