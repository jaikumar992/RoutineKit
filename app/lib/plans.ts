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
  maxStorefrontInstances: number; // Infinity for unlimited
  maxTemplates: number;
  allowedTemplateIds: string[];
  allowedCategories: string[];
  maxProducts: number; // Maximum products per routine
  allowBrandCustomization: boolean;
  allowProductSwap: boolean;
  showAnalytics: boolean;
  removeBranding: boolean;
  features: string[];
}

export const FREE_TEMPLATE_IDS = ["botanical-glow", "daily-essentials"];
export const FREE_CATEGORIES = ["skincare", "essentials"];

export const ALL_TEMPLATE_IDS = [
  "botanical-glow",
  "beauty-blush",
  "power-fit",
  "pure-hair",
  "gentleman",
  "daily-essentials",
];

export const ALL_CATEGORIES = [
  "skincare",
  "makeup",
  "fitness",
  "haircare",
  "grooming",
  "essentials",
];

export const PLANS: Record<PlanId, PlanDefinition> = {
  free: {
    id: "free",
    name: "Free",
    shopifyPlanName: null,
    priceMonthly: 0,
    priceLabel: "$0",
    description: "Launch your first routine quiz on Skincare or Daily Essentials.",
    maxRoutines: 1,
    maxStorefrontInstances: 1,
    maxTemplates: 2,
    allowedTemplateIds: FREE_TEMPLATE_IDS,
    allowedCategories: FREE_CATEGORIES,
    maxProducts: 5,
    allowBrandCustomization: false,
    allowProductSwap: false,
    showAnalytics: false,
    removeBranding: false,
    features: [
      "1 active routine",
      "1 storefront section instance",
      "Skincare & Daily Essentials categories",
      "Up to 5 products per routine",
      "Add complete routine to cart",
    ],
  },
  basic: {
    id: "basic",
    name: "Basic",
    shopifyPlanName: BASIC_PLAN_NAME,
    priceMonthly: 9.99,
    priceLabel: "$9.99/mo",
    description: "Run multiple routines across all 6 categories with custom styling & swaps.",
    maxRoutines: 3,
    maxStorefrontInstances: 3,
    maxTemplates: 6,
    allowedTemplateIds: ALL_TEMPLATE_IDS,
    allowedCategories: ALL_CATEGORIES,
    maxProducts: 15,
    allowBrandCustomization: true,
    allowProductSwap: true,
    showAnalytics: false,
    removeBranding: false,
    features: [
      "3 active routines",
      "3 storefront section instances",
      "All 6 categories & templates",
      "Up to 15 products per routine",
      "Custom styling & product swapping",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    shopifyPlanName: PRO_PLAN_NAME,
    priceMonthly: 19.99,
    priceLabel: "$19.99/mo",
    description: "Unlimited routines and storefront sections with analytics & white-label branding.",
    maxRoutines: Number.POSITIVE_INFINITY,
    maxStorefrontInstances: Number.POSITIVE_INFINITY,
    maxTemplates: 6,
    allowedTemplateIds: ALL_TEMPLATE_IDS,
    allowedCategories: ALL_CATEGORIES,
    maxProducts: 50,
    allowBrandCustomization: true,
    allowProductSwap: true,
    showAnalytics: true,
    removeBranding: true,
    features: [
      "Unlimited active routines",
      "Unlimited storefront section instances",
      "All 6 categories & templates",
      "Up to 50 products per routine",
      "Live analytics & remove RoutineKit branding",
      "Advanced customization & product swapping",
    ],
  },
};

export const PLAN_ORDER: PlanId[] = ["free", "basic", "pro"];

export function getPlanById(id: string | null | undefined): PlanDefinition {
  if (id === "basic") return PLANS.basic;
  if (id === "pro") return PLANS.pro;
  return PLANS.free;
}

export function isTemplateAllowed(planId: PlanId, templateId: string): boolean {
  return getPlanById(planId).allowedTemplateIds.includes(templateId);
}

export function isCategoryAllowed(planId: PlanId, category: string): boolean {
  return getPlanById(planId).allowedCategories.includes(category);
}

export function formatLimit(limit: number): string {
  return Number.isFinite(limit) ? String(limit) : "Unlimited";
}

export function buildThemeEditorDeepLink(shop: string, apiKey?: string): string {
  const host = shop.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
  const clientId = apiKey || "8f9736df4b3e6d7e3e9277f903e9dbf5";
  return `https://${host}/admin/themes/current/editor?context=apps&activateAppId=${clientId}/routine-builder`;
}
