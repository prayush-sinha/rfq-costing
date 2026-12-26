export const DEMO_ACCOUNTS = {
  estimator: {
    email: "estimator@companya.in",
    label: "Estimator",
    roleSummary: "RFQs, AI Intake, 3-Tier Costing",
  },
  sales_head: {
    email: "saleshead@companya.in",
    label: "Sales Head",
    roleSummary: ">₹25L Approvals, Rate Master, PDF Export",
  },
} as const;

export type DemoRole = keyof typeof DEMO_ACCOUNTS;

export function isDemoModeEnabled(): boolean {
  return (
    process.env.NEXT_PUBLIC_DEMO_MODE === "true" &&
    Boolean(process.env.DEMO_PASSWORD && process.env.DEMO_PASSWORD.trim().length > 0)
  );
}
