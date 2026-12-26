"use client";

export type BannerVariant = "success" | "error" | "warning" | "info";

interface StatusBannerProps {
  variant: BannerVariant;
  message: string;
  onDismiss?: () => void;
}

const STYLES: Record<BannerVariant, string> = {
  success:
    "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900",
  error:
    "bg-red-50 text-red-800 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900",
  warning:
    "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900",
  info:
    "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900",
};

const LABELS: Record<BannerVariant, string> = {
  success: "Success",
  error: "Error",
  warning: "Notice",
  info: "Info",
};

export function StatusBanner({ variant, message, onDismiss }: StatusBannerProps) {
  const role = variant === "error" ? "alert" : "status";

  return (
    <div
      role={role}
      className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-xs ${STYLES[variant]}`}
    >
      <div className="flex items-start gap-2">
        <span className="mt-0.5 shrink-0 font-mono text-[10px] font-bold uppercase tracking-wider opacity-80">
          {LABELS[variant]}:
        </span>
        <span className="leading-relaxed">{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="shrink-0 rounded px-1 text-current opacity-60 hover:opacity-100"
        >
          ✕
        </button>
      )}
    </div>
  );
}
