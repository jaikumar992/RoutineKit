import type { LoaderFunctionArgs } from "react-router";
import { corsJson, corsPreflight } from "../lib/cors.server";
import {
  getShopConfig,
  listRoutines,
} from "../lib/db-service.server";
import { getStorefrontEntitlements } from "../lib/billing.server";
import { getTemplateById } from "../data/templates";
import { getCategoryPreset } from "../data/category-presets";

export async function loader({ request }: LoaderFunctionArgs) {
  if (request.method === "OPTIONS") return corsPreflight();

  const url = new URL(request.url);
  const shop = url.searchParams.get("shop")?.trim();
  const routineKey =
    url.searchParams.get("routineId")?.trim() ||
    url.searchParams.get("routine")?.trim() ||
    "";

  if (!shop) {
    return corsJson({ error: "Missing shop query parameter" }, 400);
  }

  try {
    const [config, allRoutines, entitlements] = await Promise.all([
      getShopConfig(shop),
      listRoutines(shop),
      getStorefrontEntitlements(shop),
    ]);

    const published = allRoutines.filter((r) => r.status === "published");
    const assignedRoutine =
      (routineKey
        ? published.find(
            (r) =>
              r.id === routineKey ||
              r.slug === routineKey ||
              r.title.toLowerCase() === routineKey.toLowerCase(),
          )
        : null) ??
      published.find((r) => r.isDefault) ??
      published[0] ??
      null;

    const category = assignedRoutine?.category ?? "skincare";
    const preset = getCategoryPreset(category);
    const activeTemplate = getTemplateById(
      assignedRoutine?.templateId ?? config.activeTemplateId,
    );

    const quizQuestions = preset.questions.map((q) => ({
      key: q.key === "primaryGoal" ? "goals" : q.key,
      prompt: q.label,
      description: q.helper,
      type: q.key === "budgetTier" ? "budget" : "single",
      options: q.options.map((opt) => ({
        value: opt.value,
        label: opt.label,
      })),
    }));

    return corsJson({
      shop,
      routine: assignedRoutine
        ? {
            id: assignedRoutine.id,
            slug: assignedRoutine.slug,
            title: assignedRoutine.title,
            category: assignedRoutine.category,
            categoryLabel: preset.label,
            templateId: assignedRoutine.templateId,
            description: assignedRoutine.description,
            stepCount: assignedRoutine.steps.length,
          }
        : null,
      publishedRoutines: published.map((r) => ({
        id: r.id,
        slug: r.slug,
        title: r.title,
        category: r.category,
        templateId: r.templateId,
        stepCount: r.steps.length,
      })),
      template: activeTemplate,
      appearance: config.appearance,
      questions: quizQuestions,
      entitlements: {
        planId: entitlements.id,
        maxStorefrontInstances: Number.isFinite(entitlements.maxStorefrontInstances)
          ? entitlements.maxStorefrontInstances
          : null,
        allowProductSwap: entitlements.allowProductSwap,
        removeBranding: entitlements.removeBranding,
        allowCustomStyling: entitlements.allowBrandCustomization,
      },
    });
  } catch (err) {
    return corsJson(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to load storefront routine config",
      },
      500,
    );
  }
}
