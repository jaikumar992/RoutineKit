import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { z } from "zod";
import { corsJson, corsPreflight } from "../lib/cors.server";
import {
  getShopConfig,
  listProductMappings,
  listRoutines,
  recordAnalyticsEvent,
} from "../lib/db-service.server";
import { getStorefrontEntitlements } from "../lib/billing.server";
import { buildRecommendation } from "../lib/engine.server";
import type { ProductMappingDTO, RoutineCategory } from "../types/routine";

const RecommendSchema = z.object({
  shop: z.string().min(1, "Missing shop domain"),
  routineId: z.string().optional(),
  category: z
    .enum(["skincare", "makeup", "fitness", "haircare", "grooming", "essentials"])
    .optional(),
  goals: z.array(z.string()).default(["hydration"]),
  budgetTier: z.enum(["essential", "mid", "luxury", "any"]).default("mid"),
  profileType: z.string().optional(),
  maxSteps: z.number().int().min(1).max(12).optional(),
  trackEvent: z.boolean().optional().default(true),
});

export async function loader({ request }: LoaderFunctionArgs) {
  if (request.method === "OPTIONS") return corsPreflight();
  return corsJson({
    ok: true,
    message: "POST JSON payload with shop domain to generate a personalized routine.",
  });
}

export async function action({ request }: ActionFunctionArgs) {
  if (request.method === "OPTIONS") return corsPreflight();
  if (request.method !== "POST") {
    return corsJson({ error: "Method not allowed" }, 405);
  }

  try {
    const body = await request.json();
    const parsed = RecommendSchema.safeParse(body);
    if (!parsed.success) {
      return corsJson(
        { error: "Invalid request payload", details: parsed.error.flatten() },
        400,
      );
    }

    const shop = parsed.data.shop.trim();
    const [config, allRoutines, allProducts, entitlements] = await Promise.all([
      getShopConfig(shop),
      listRoutines(shop),
      listProductMappings(shop),
      getStorefrontEntitlements(shop),
    ]);

    const published = allRoutines.filter((r) => r.status === "published");
    const targetRoutine = parsed.data.routineId
      ? published.find(
          (r) =>
            r.id === parsed.data.routineId ||
            r.slug === parsed.data.routineId,
        )
      : published.find((r) =>
          parsed.data.category ? r.category === parsed.data.category : r.isDefault,
        ) ?? published[0];

    const category: RoutineCategory =
      targetRoutine?.category ?? parsed.data.category ?? "skincare";

    // Build product pool STRICTLY from real products assigned to the target routine
    // or mapped to the same shop & category. Never fall back to unrelated/fake products.
    let pool: ProductMappingDTO[] = [];
    if (targetRoutine && targetRoutine.steps.length > 0) {
      const assignedVariantIds = new Set(
        targetRoutine.steps
          .map((s) => s.shopifyVariantId)
          .filter((v): v is string => Boolean(v)),
      );
      pool = allProducts.filter((p) =>
        assignedVariantIds.has(p.shopifyVariantId),
      );
    }
    if (pool.length === 0) {
      pool = allProducts.filter((p) => p.category === category);
    }

    if (pool.length === 0) {
      return corsJson(
        {
          error:
            "No published Shopify products are mapped to this routine yet. Open RoutineKit Admin to publish products.",
          amSteps: [],
          pmSteps: [],
          totalPriceCents: 0,
        },
        404,
      );
    }

    const result = buildRecommendation(
      pool,
      {
        category,
        goals: parsed.data.goals,
        budgetTier: parsed.data.budgetTier,
        profileType: parsed.data.profileType,
        maxSteps: Math.min(
          parsed.data.maxSteps ?? config.maxStepsPerRoutine,
          entitlements.maxProducts,
        ),
      },
      {
        autoExcludeOutOfStock: config.autoExcludeOutOfStock,
        budgetFlexibilityPct: config.budgetFlexibilityPct,
        maxStepsPerRoutine: Math.min(config.maxStepsPerRoutine, entitlements.maxProducts),
        isDemoData: false,
      },
    );

    if (parsed.data.trackEvent) {
      await recordAnalyticsEvent(shop, "quiz_complete", {
        routineId: targetRoutine?.id,
        category,
        valueCents: result.totalPriceCents,
      });
    }

    return corsJson({
      ...result,
      routineId: targetRoutine?.id ?? null,
      routineTitle: targetRoutine?.title ?? result.routineTitle,
      allowProductSwap: entitlements.allowProductSwap,
      removeBranding: entitlements.removeBranding,
    });
  } catch (err) {
    return corsJson(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to generate personalized routine",
      },
      500,
    );
  }
}
