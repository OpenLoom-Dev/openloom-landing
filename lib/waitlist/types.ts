export type WaitlistTier = "waitlist" | "founding_cohort";
export type AskUseCase = "saas" | "internal" | "api" | "agency";
export type AskBottleneck = "architecture" | "uiux" | "coding" | "security";

export const FOUNDING_CAP = 100;

export const VALID_USE_CASES = new Set<AskUseCase>([
  "saas",
  "internal",
  "api",
  "agency",
]);

export const VALID_BOTTLENECKS = new Set<AskBottleneck>([
  "architecture",
  "uiux",
  "coding",
  "security",
]);

export interface AskProfile {
  useCase?: AskUseCase;
  bottleneck?: AskBottleneck;
  frustration?: string;
  answeredAt?: string;
}

export interface AttributionData {
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}

export interface PaymentInfo {
  provider: "revenuecat";
  appUserId: string;
  productId?: string;
  entitlementId?: string;
  store?: string;
  sandbox?: boolean;
  paidAt?: string;
}

export interface WaitlistRecord {
  id: string;
  spotNumber: number;
  email: string;
  tier: WaitlistTier;
  foundingNumber: number | null;
  source: string;
  ask: AskProfile | null;
  attribution: AttributionData | null;
  payment: PaymentInfo | null;
  createdAt: string;
  updatedAt: string;
}

export interface WaitlistStats {
  totalCount: number;
  waitlistCount: number;
  foundingCount: number;
  foundingCap: number;
  foundingRemaining: number;
  askAnsweredCount: number;
  useCaseCounts: Record<AskUseCase, number>;
  bottleneckCounts: Record<AskBottleneck, number>;
}
