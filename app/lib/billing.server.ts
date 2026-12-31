import {
  BASIC_PLAN_NAME,
  PRO_PLAN_NAME,
  getPlanById,
  type PlanDefinition,
  type PlanId,
} from "./plans";

export interface ActiveSubscriptionInfo {
  id: string;
  name: string;
  status: string;
  test: boolean;
}

export interface ShopBillingStatus {
  planId: PlanId;
  plan: PlanDefinition;
  activeSubscription: ActiveSubscriptionInfo | null;
  billingError: string | null;
}

export function isBillingTestMode(): boolean {
  return process.env.SHOPIFY_BILLING_TEST !== "false" && process.env.NODE_ENV !== "production";
}

interface BillingCheckResult {
  hasActivePayment?: boolean;
  appSubscriptions?: Array<{
    id: string;
    name: string;
    status?: string;
    test?: boolean;
  }>;
}

interface ShopifyBillingHelper {
  check: (options?: {
    plans?: string[];
    isTest?: boolean;
  }) => Promise<BillingCheckResult>;
}

/**
 * Checks the shop's active Shopify App Subscription via the official Shopify Billing API.
 * Never simulates paid plans — if no active subscription is returned by Shopify,
 * the shop is safely treated as Free.
 */
export async function getShopBillingStatus(
  billing: ShopifyBillingHelper,
): Promise<ShopBillingStatus> {
  try {
    const result = await billing.check({
      plans: [BASIC_PLAN_NAME, PRO_PLAN_NAME],
      isTest: isBillingTestMode(),
    });

    const subs = result.appSubscriptions ?? [];
    const proSub = subs.find((s) => s.name === PRO_PLAN_NAME);
    const basicSub = subs.find((s) => s.name === BASIC_PLAN_NAME);

    if (proSub) {
      return {
        planId: "pro",
        plan: getPlanById("pro"),
        activeSubscription: {
          id: proSub.id,
          name: proSub.name,
          status: proSub.status ?? "ACTIVE",
          test: Boolean(proSub.test),
        },
        billingError: null,
      };
    }

    if (basicSub) {
      return {
        planId: "basic",
        plan: getPlanById("basic"),
        activeSubscription: {
          id: basicSub.id,
          name: basicSub.name,
          status: basicSub.status ?? "ACTIVE",
          test: Boolean(basicSub.test),
        },
        billingError: null,
      };
    }

    return {
      planId: "free",
      plan: getPlanById("free"),
      activeSubscription: null,
      billingError: null,
    };
  } catch (err) {
    return {
      planId: "free",
      plan: getPlanById("free"),
      activeSubscription: null,
      billingError:
        err instanceof Error ? err.message : "Unable to verify Shopify subscription status.",
    };
  }
}
