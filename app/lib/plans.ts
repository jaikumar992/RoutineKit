export const BASIC_PLAN_NAME = "Basic Plan";
export const PRO_PLAN_NAME = "Pro Plan";

export type PlanId = "free" | "basic" | "pro";

export interface PlanDefinition {
  id: PlanId;
  name: string;
  shopifyPlanName: string | null;
  priceMonthly: number;
  priceLabel: string;
  description: string;
  maxRoutines: number; // Infinity for unlimited
  maxTemplates: number;
  allowedTemplateIds: string[];
  maxProducts: number; // Infinity for unlimited
  allowBrandCustomization: boolean;
  allowProductSwap: boolean;
  showAnalytics: boolean;
  removeBranding: boolean;
  features: string[];
}

export const FREE_TEMPLATE_IDS = ["botanical-glow", "daily-essentials"];
export const ALL_TEMPLATE_IDS = [
  "botanical-glow",
  "beauty-blush",
  "power-fit",
  "pure-hair",
  "gentleman",
  "daily-essentials",
];

export const PLANS: Record<PlanId, PlanDefinition> = {
  free: {
    id: "free",
    name: "Free",
    shopifyPlanName: null,
    priceMonthly: 0,
    priceLabel: "$0",
    description: "Launch your first personalized routine quiz and start converting shoppers.",
    maxRoutines: 1,
    maxTemplates: 2,
    allowedTemplateIds: FREE_TEMPLATE_IDS,
    maxProducts: 10,
    allowBrandCustomization: false,
    allowProductSwap: false,
    showAnalytics: false,
    removeBranding: false,
    features: [
      "1 active routine",
      "2 starter templates (Botanical Glow & Daily Essentials)",
      "Up to 10 Shopify products",
      "Automatic quiz & recommendations",
      "Add complete routine to cart",
    ],
  },
  basic: {
    id: "basic",
    name: "Basic",
    shopifyPlanName: BASIC_PLAN_NAME,
    priceMonthly: 9.99,
    priceLabel: "$9.99/mo",
    description: "Unlock all 6 templates, brand colors, and product swapping for growing stores.",
    maxRoutines: 5,
    maxTemplates: 6,
    allowedTemplateIds: ALL_TEMPLATE_IDS,
    maxProducts: 100,
    allowBrandCustomization: true,
    allowProductSwap: true,
    showAnalytics: false,
    removeBranding: false,
    features: [
      "Up to 5 routines",
      "All 6 premium templates",
      "Up to 100 Shopify products",
      "Brand color customization",
      "Customer product swapping",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    shopifyPlanName: PRO_PLAN_NAME,
    priceMonthly: 19.99,
    priceLabel: "$19.99/mo",
    description: "Unlimited scale, live analytics, and white-label storefront branding.",
    maxRoutines: Number.POSITIVE_INFINITY,
    maxTemplates: 6,
    allowedTemplateIds: ALL_TEMPLATE_IDS,
    maxProducts: Number.POSITIVE_INFINITY,
    allowBrandCustomization: true,
    allowProductSwap: true,
    showAnalytics: true,
    removeBranding: true,
    features: [
      "Unlimited routines",
      "All 6 premium templates",
      "Unlimited Shopify products",
      "Live funnel & revenue analytics",
      "Remove RoutineKit branding",
      "Brand colors & product swapping",
    ],
  },
};

export const PLAN_ORDER: PlanId[] = ["free", "basic", "pro"];

export function getPlanById(id: PlanId): PlanDefinition {
  return PLANS[id] ?? PLANS.free;
}

export function isTemplateAllowed(planId: PlanId, templateId: string): boolean {
  return getPlanById(planId).allowedTemplateIds.includes(templateId);
}

export function formatLimit(limit: number): string {
  return Number.isFinite(limit) ? String(limit) : "Unlimited";
}
