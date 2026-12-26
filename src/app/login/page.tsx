import { Suspense } from "react";
import { isDemoModeEnabled } from "@/lib/auth/demo";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  const demoEnabled = isDemoModeEnabled();

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 px-4 py-10 dark:bg-zinc-950 font-sans">
      <Suspense fallback={<div className="text-sm text-zinc-500">Loading workspace...</div>}>
        <LoginForm demoEnabled={demoEnabled} />
      </Suspense>
    </div>
  );
}
