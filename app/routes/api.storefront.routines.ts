import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { z } from "zod";
import { corsJson, corsPreflight } from "../lib/cors.server";
import {
  findSharedRoutine,
  recordAnalyticsEvent,
  saveCustomerRoutine,
} from "../lib/db-service.server";
import { DEMO_SHOP } from "../data/demo-data";

const SaveSchema = z.object({
  shop: z.string().min(1).optional(),
  customerName: z.string().max(120).nullable().optional(),
  customerEmail: z.string().email().nullable().optional(),
  routineTitle: z.string().min(1).max(160),
  category: z.enum([
    "skincare",
    "makeup",
    "fitness",
    "haircare",
    "grooming",
    "essentials",
  ]),
  budgetTier: z.enum(["essential", "mid", "luxury", "any"]).default("mid"),
  answers: z.record(z.any()).default({}),
  amSteps: z.array(z.any()).default([]),
  pmSteps: z.array(z.any()).default([]),
  totalPriceCents: z.number().int().nonnegative().default(0),
  currency: z.string().default("USD"),
  addedToCart: z.boolean().default(false),
});

export async function loader({ request }: LoaderFunctionArgs) {
  if (request.method === "OPTIONS") return corsPreflight();
  const url = new URL(request.url);
  const token = url.searchParams.get("token");
  if (!token) {
    return corsJson({ error: "Missing share token" }, 400);
  }
  const routine = await findSharedRoutine(token);
  if (!routine) {
    return corsJson({ error: "Routine not found" }, 404);
  }
  return corsJson({ routine });
}

export async function action({ request }: ActionFunctionArgs) {
  if (request.method === "OPTIONS") return corsPreflight();
  if (request.method !== "POST") return corsJson({ error: "Method not allowed" }, 405);

  try {
    const body = await request.json();
    const parsed = SaveSchema.safeParse(body);
    if (!parsed.success) {
      return corsJson(
        { error: "Invalid routine payload", details: parsed.error.flatten() },
        400,
      );
    }

    const shop = parsed.data.shop?.trim() || DEMO_SHOP;
    const saved = await saveCustomerRoutine(shop, {
      customerName: parsed.data.customerName ?? null,
      customerEmail: parsed.data.customerEmail ?? null,
      routineTitle: parsed.data.routineTitle,
      category: parsed.data.category,
      budgetTier: parsed.data.budgetTier,
      answers: parsed.data.answers as Record<string, string | string[]>,
      amSteps: parsed.data.amSteps,
      pmSteps: parsed.data.pmSteps,
      totalPriceCents: parsed.data.totalPriceCents,
      currency: parsed.data.currency,
      addedToCart: parsed.data.addedToCart,
    });

    await recordAnalyticsEvent(shop, "routine_saved", {
      category: saved.category,
      valueCents: saved.totalPriceCents,
    });

    return corsJson({ routine: saved, shareToken: saved.shareToken }, 201);
  } catch (err) {
    return corsJson(
      { error: err instanceof Error ? err.message : "Failed to save routine" },
      500,
    );
  }
}
