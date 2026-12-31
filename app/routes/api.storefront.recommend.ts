import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { z } from "zod";
import { corsJson, corsPreflight } from "../lib/cors.server";
import {
  getShopConfig,
  listProductMappings,
  recordAnalyticsEvent,
} from "../lib/db-service.server";
import { buildRecommendation } from "../lib/engine.server";

const RecommendSchema = z.object({
  shop: z.string().min(1, "Missing shop domain"),
  category: z.enum([
    "skincare",
    "makeup",
    "fitness",
    "haircare",
    "grooming",
    "essentials",
  ]),
  goals: z.array(z.string()).default(["hydration"]),
  budgetTier: z.enum(["essential", "mid", "luxury", "any"]).default("mid"),
  profileType: z.string().optional(),
  maxSteps: z.number().int().min(1).max(10).optional(),
  trackEvent: z.boolean().optional().default(true),
});

export async function loader({ request }: LoaderFunctionArgs) {
  if (request.method === "OPTIONS") return corsPreflight();
  return corsJson({ ok: true, message: "POST JSON payload with shop domain to generate a personalized routine." });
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
    const [config, products] = await Promise.all([
      getShopConfig(shop),
      listProductMappings(shop),
    ]);

    if (products.length === 0) {
      return corsJson(
        {
          error: "This store has not published any routine products yet.",
          amSteps: [],
          pmSteps: [],
        },
        404,
      );
    }

    const result = buildRecommendation(
      products,
      {
        category: parsed.data.category,
        goals: parsed.data.goals,
        budgetTier: parsed.data.budgetTier,
        profileType: parsed.data.profileType,
        maxSteps: parsed.data.maxSteps,
      },
      {
        autoExcludeOutOfStock: config.autoExcludeOutOfStock,
        budgetFlexibilityPct: config.budgetFlexibilityPct,
        maxStepsPerRoutine: config.maxStepsPerRoutine,
        isDemoData: false,
      },
    );

    if (parsed.data.trackEvent) {
      await recordAnalyticsEvent(shop, "quiz_complete", {
        category: parsed.data.category,
        valueCents: result.totalPriceCents,
      });
    }

    return corsJson({
      ...result,
      allowProductSwap: config.allowProductSwap,
    });
  } catch (err) {
    return corsJson(
      { error: err instanceof Error ? err.message : "Failed to generate routine" },
      500,
    );
  }
}
