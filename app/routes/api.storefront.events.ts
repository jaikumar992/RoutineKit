import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { z } from "zod";
import { corsJson, corsPreflight } from "../lib/cors.server";
import { recordAnalyticsEvent } from "../lib/db-service.server";
import { DEMO_SHOP } from "../data/demo-data";

const EventSchema = z.object({
  shop: z.string().min(1).optional(),
  eventType: z.enum([
    "quiz_start",
    "quiz_complete",
    "routine_saved",
    "routine_shared",
    "add_to_cart",
    "product_swap",
  ]),
  routineId: z.string().optional(),
  category: z.string().optional(),
  valueCents: z.number().int().nonnegative().optional(),
});

export async function loader({ request }: LoaderFunctionArgs) {
  if (request.method === "OPTIONS") return corsPreflight();
  return corsJson({ ok: true });
}

export async function action({ request }: ActionFunctionArgs) {
  if (request.method === "OPTIONS") return corsPreflight();
  if (request.method !== "POST") return corsJson({ error: "Method not allowed" }, 405);

  try {
    const body = await request.json();
    const parsed = EventSchema.safeParse(body);
    if (!parsed.success) {
      return corsJson({ error: "Invalid event payload" }, 400);
    }

    const shop = parsed.data.shop?.trim() || DEMO_SHOP;
    await recordAnalyticsEvent(shop, parsed.data.eventType, {
      routineId: parsed.data.routineId,
      category: parsed.data.category,
      valueCents: parsed.data.valueCents,
    });

    return corsJson({ ok: true });
  } catch {
    return corsJson({ error: "Failed to record event" }, 500);
  }
}
