import prisma from "../db.server";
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
  isDemoPlanActive: boolean;
  demoSwitcherAllowed: boolean;
}

export function isBillingTestMode(): boolean {
  return process.env.SHOPIFY_BILLING_TEST !== "false" && process.env.NODE_ENV !== "production";
}

/**
 * Strictly restricts temporary demo plan switching to explicitly allowlisted
 * development shops. Production merchants on any other shop can NEVER bypass
 * Shopify Billing.
 */
export function isDemoPlanAllowedForShop(shop: string): boolean {
  if (process.env.DEMO_PLAN_ENABLED === "false") return false;
  const normalized = shop.trim().toLowerCase();
  const allowRaw =
    process.env.DEMO_PLAN_SHOPS ||
    "routinekit.myshopify.com,festive-footer.myshopify.com";
  const allowlist = allowRaw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return allowlist.includes(normalized);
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

export async function setDemoPlanForShop(
  shop: string,
  planId: PlanId,
): Promise<{ ok: boolean; error?: string }> {
  if (!isDemoPlanAllowedForShop(shop)) {
    return {
      ok: false,
      error: "Demo plan switching is restricted to authorized development stores.",
    };
  }
  await prisma.shopConfig.upsert({
    where: { shop },
    update: { demoPlan: planId },
    create: {
      shop,
      storeName: shop.replace(/\.myshopify\.com$/i, "") || "My Shopify Store",
      demoPlan: planId,
      isDemoMode: false,
    },
  });
  return { ok: true };
}

export async function clearDemoPlanForShop(shop: string): Promise<void> {
  if (!isDemoPlanAllowedForShop(shop)) return;
  await prisma.shopConfig.updateMany({
    where: { shop },
    data: { demoPlan: null },
  });
}

/**
 * Resolves the shop's active plan entitlement.
 * - For authorized dev shops with a persisted demoPlan in Neon, returns that demo plan.
 * - For all other shops (production), verifies via official Shopify Billing API.
 */
export async function getShopBillingStatus(
  billing: ShopifyBillingHelper,
  shop?: string,
): Promise<ShopBillingStatus> {
  const demoSwitcherAllowed = shop ? isDemoPlanAllowedForShop(shop) : false;

  if (shop && demoSwitcherAllowed) {
    try {
      const cfg = await prisma.shopConfig.findUnique({
        where: { shop },
        select: { demoPlan: true },
      });
      if (cfg?.demoPlan === "free" || cfg?.demoPlan === "basic" || cfg?.demoPlan === "pro") {
        const plan = getPlanById(cfg.demoPlan);
        return {
          planId: plan.id,
          plan,
          activeSubscription: null,
          billingError: null,
          isDemoPlanActive: true,
          demoSwitcherAllowed: true,
        };
      }
    } catch {
      // fall through to real Shopify billing check
    }
  }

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
        isDemoPlanActive: false,
        demoSwitcherAllowed,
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
        isDemoPlanActive: false,
        demoSwitcherAllowed,
      };
    }

    return {
      planId: "free",
      plan: getPlanById("free"),
      activeSubscription: null,
      billingError: null,
      isDemoPlanActive: false,
      demoSwitcherAllowed,
    };
  } catch (err) {
    return {
      planId: "free",
      plan: getPlanById("free"),
      activeSubscription: null,
      billingError:
        err instanceof Error ? err.message : "Unable to verify Shopify subscription status.",
      isDemoPlanActive: false,
      demoSwitcherAllowed,
    };
  }
}

/**
 * Helper for public storefront endpoints to read the shop's persisted
 * entitlement (for dev demo plan or Free default) without calling Admin API.
 */
export async function getStorefrontEntitlements(shop: string): Promise<PlanDefinition> {
  if (isDemoPlanAllowedForShop(shop)) {
    const cfg = await prisma.shopConfig.findUnique({
      where: { shop },
      select: { demoPlan: true },
    });
    if (cfg?.demoPlan === "free" || cfg?.demoPlan === "basic" || cfg?.demoPlan === "pro") {
      return getPlanById(cfg.demoPlan);
    }
  }
  // Safe default when queried without Admin session context
  return getPlanById("free");
}
