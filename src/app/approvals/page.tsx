import { requireUser } from "@/lib/auth/guards";
import { isDemoModeEnabled } from "@/lib/auth/demo";
import { Navbar } from "@/components/Navbar";
import { ApprovalsClient } from "./ApprovalsClient";
import { getQuotesForReview } from "./actions";

export const dynamic = "force-dynamic";

export default async function ApprovalsPage() {
  const user = await requireUser();
  const quotes = await getQuotesForReview();
  const pendingApprovalsCount = quotes.filter((q) => q.status === "pending_approval").length;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 font-sans">
      <Navbar
        user={user}
        demoMode={isDemoModeEnabled()}
        pendingApprovalsCount={pendingApprovalsCount}
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <ApprovalsClient quotes={quotes} userRole={user.role} />
      </main>
    </div>
  );
}
