import type { LoaderFunctionArgs } from "react-router";
import { corsJson, corsPreflight } from "../lib/cors.server";
import {
  getShopConfig,
  listQuizQuestions,
  listRoutines,
} from "../lib/db-service.server";
import { getTemplateById } from "../data/templates";

export async function loader({ request }: LoaderFunctionArgs) {
  if (request.method === "OPTIONS") return corsPreflight();

  const url = new URL(request.url);
  const shop = url.searchParams.get("shop")?.trim();
  if (!shop) {
    return corsJson({ error: "Missing shop query parameter" }, 400);
  }

  try {
    const [config, questions, routines] = await Promise.all([
      getShopConfig(shop),
      listQuizQuestions(shop),
      listRoutines(shop),
    ]);

    const activeTemplate = getTemplateById(config.activeTemplateId);

    return corsJson({
      shop,
      config,
      template: activeTemplate,
      questions: questions.filter((q) => q.enabled),
      publishedRoutinesCount: routines.filter((r) => r.status === "published").length,
      isDemoMode: false,
    });
  } catch (err) {
    return corsJson(
      { error: err instanceof Error ? err.message : "Failed to load storefront config" },
      500,
    );
  }
}
