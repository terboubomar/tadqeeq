/**
 * Tadqeeq's two platforms, picked after signing in: «تدقيق الفواتير», the invoice audit and performance center (the
 * main app), and «التعويضات», the compensation center (home of the «استرداد» product). Subscribed clients who can use
 * both choose one; everyone else goes straight to the one they can open.
 */
import type { WorkspacePermission } from "./workspace-access";

export type SuiteKey = "mizan" | "istirdad";

export interface Suite {
  key: SuiteKey;
  name: string;
  nameEn: string;
  descriptor: string;
  descriptorEn: string;
  /** Where the platform opens. */
  path: "/dashboard" | "/compensation";
}

export const SUITES: Record<SuiteKey, Suite> = {
  mizan: {
    key: "mizan",
    name: "تدقيق الفواتير",
    nameEn: "Invoice audit",
    descriptor: "مطابقة فواتير المنصات، الفروقات، والمتابعة اليومية",
    descriptorEn: "Platform invoice matching, differences and daily tracking",
    path: "/dashboard",
  },
  istirdad: {
    key: "istirdad",
    name: "التعويضات",
    nameEn: "Compensation",
    descriptor: "طلبات التعويض من المنصات وأدلتها من الفروع",
    descriptorEn: "Compensation claims to the platforms, with evidence from the branches",
    path: "/compensation",
  },
};

export const SUITE_ORDER: SuiteKey[] = ["mizan", "istirdad"];

/** Permissions that open «تدقيق الفواتير»: any of its reports or audit screens. */
const MIZAN_PERMISSIONS: WorkspacePermission[] = ["reports.read", "financials.read", "periods.read"];

export interface SuiteAccessInput {
  onboardingStatus: string;
  trial: boolean;
  isPlatformAdmin: boolean;
  can: (permission: WorkspacePermission) => boolean;
}

/** Which platforms this person can open, and whether they are a subscribed client (the picker is for them). */
export function suiteAccess(input: SuiteAccessInput): { mizan: boolean; istirdad: boolean; subscribed: boolean } {
  return {
    mizan: MIZAN_PERMISSIONS.some((permission) => input.can(permission)),
    istirdad: input.can("compensation.read"),
    subscribed: input.isPlatformAdmin || (input.onboardingStatus === "active" && !input.trial),
  };
}

/** Where to go after signing in: a platform's path, or null to show the picker (subscribed, both open). */
export function startDestination(access: ReturnType<typeof suiteAccess>): Suite["path"] | null {
  if (access.subscribed && access.mizan && access.istirdad) return null;
  if (!access.mizan && access.istirdad) return SUITES.istirdad.path;
  return SUITES.mizan.path;
}
