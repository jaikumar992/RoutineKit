import prisma from "../db.server";
import {
  CATEGORY_LABELS,
  DEMO_QUIZ_QUESTIONS,
} from "../data/demo-data";
import { getTemplateById } from "../data/templates";
import type {
  AnalyticsOverviewDTO,
  AppearanceConfig,
  BudgetTier,
  ProductMappingDTO,
  QuizQuestionDTO,
  RoutineCategory,
  RoutineDTO,
  RoutineStatus,
  RoutineStepDTO,
  SavedRoutineDTO,
  ShopConfigDTO,
} from "../types/routine";

export function hasDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL || "";
  return url.startsWith("postgres://") || url.startsWith("postgresql://");
}

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "")
      .slice(0, 64) || `routine-${Date.now()}`
  );
}

// =========================================================
// SHOP CONFIG (Neon PostgreSQL)
// =========================================================
export async function getShopConfig(shop: string): Promise<ShopConfigDTO> {
  const tplDefault = getTemplateById("botanical-glow");
  const existing = await prisma.shopConfig.upsert({
    where: { shop },
    update: {},
    create: {
      shop,
      storeName: shop.replace(/\.myshopify\.com$/i, "") || "My Shopify Store",
      currency: "USD",
      activeTemplateId: tplDefault.id,
      buttonText: "Find My Routine",
      widgetPlacement: "floating-and-section",
      allowProductSwap: true,
      allowSaveShare: true,
      showMorningEvening: true,
      autoExcludeOutOfStock: true,
      budgetFlexibilityPct: 15,
      maxStepsPerRoutine: 6,
      appearanceJson: JSON.stringify(tplDefault.appearance),
      quizIntroTitle: "Build Your Personal Routine",
      quizIntroSubtitle:
        "Answer a few quick questions to get a curated morning and evening regimen tailored to your goals.",
      isDemoMode: false,
    },
  });

  const tpl = getTemplateById(existing.activeTemplateId);
  const parsedAppearance = safeJsonParse<Partial<AppearanceConfig>>(
    existing.appearanceJson,
    {},
  );

  return {
    shop: existing.shop,
    storeName: existing.storeName,
    currency: existing.currency,
    activeTemplateId: existing.activeTemplateId,
    buttonText: existing.buttonText,
    widgetPlacement: existing.widgetPlacement,
    allowProductSwap: existing.allowProductSwap,
    allowSaveShare: existing.allowSaveShare,
    showMorningEvening: existing.showMorningEvening,
    autoExcludeOutOfStock: existing.autoExcludeOutOfStock,
    budgetFlexibilityPct: existing.budgetFlexibilityPct,
    maxStepsPerRoutine: existing.maxStepsPerRoutine,
    appearance: { ...tpl.appearance, ...parsedAppearance },
    quizIntroTitle: existing.quizIntroTitle,
    quizIntroSubtitle: existing.quizIntroSubtitle,
    contactEmail: existing.contactEmail ?? "",
    isDemoMode: false,
  };
}

export async function updateShopConfig(
  shop: string,
  patch: Partial<Omit<ShopConfigDTO, "shop">>,
): Promise<ShopConfigDTO> {
  const current = await getShopConfig(shop);
  const merged: ShopConfigDTO = {
    ...current,
    ...patch,
    shop,
    isDemoMode: false,
    appearance: patch.appearance
      ? { ...current.appearance, ...patch.appearance }
      : current.appearance,
  };

  await prisma.shopConfig.upsert({
    where: { shop },
    create: {
      shop,
      storeName: merged.storeName,
      currency: merged.currency,
      activeTemplateId: merged.activeTemplateId,
      buttonText: merged.buttonText,
      widgetPlacement: merged.widgetPlacement,
      allowProductSwap: merged.allowProductSwap,
      allowSaveShare: merged.allowSaveShare,
      showMorningEvening: merged.showMorningEvening,
      autoExcludeOutOfStock: merged.autoExcludeOutOfStock,
      budgetFlexibilityPct: merged.budgetFlexibilityPct,
      maxStepsPerRoutine: merged.maxStepsPerRoutine,
      appearanceJson: JSON.stringify(merged.appearance),
      quizIntroTitle: merged.quizIntroTitle,
      quizIntroSubtitle: merged.quizIntroSubtitle,
      contactEmail: merged.contactEmail || null,
      isDemoMode: false,
    },
    update: {
      storeName: merged.storeName,
      currency: merged.currency,
      activeTemplateId: merged.activeTemplateId,
      buttonText: merged.buttonText,
      widgetPlacement: merged.widgetPlacement,
      allowProductSwap: merged.allowProductSwap,
      allowSaveShare: merged.allowSaveShare,
      showMorningEvening: merged.showMorningEvening,
      autoExcludeOutOfStock: merged.autoExcludeOutOfStock,
      budgetFlexibilityPct: merged.budgetFlexibilityPct,
      maxStepsPerRoutine: merged.maxStepsPerRoutine,
      appearanceJson: JSON.stringify(merged.appearance),
      quizIntroTitle: merged.quizIntroTitle,
      quizIntroSubtitle: merged.quizIntroSubtitle,
      contactEmail: merged.contactEmail || null,
      isDemoMode: false,
    },
  });

  return merged;
}

// =========================================================
// ROUTINES CRUD (Neon PostgreSQL)
// =========================================================
export async function listRoutines(shop: string): Promise<RoutineDTO[]> {
  const rows = await prisma.routine.findMany({
    where: { shop },
    include: { steps: { orderBy: { position: "asc" } } },
    orderBy: { updatedAt: "desc" },
  });

  return rows.map((r) => ({
    id: r.id,
    shop: r.shop,
    title: r.title,
    slug: r.slug,
    description: r.description,
    category: r.category as RoutineCategory,
    templateId: r.templateId,
    status: r.status as RoutineStatus,
    goalTags: r.goalTags,
    budgetTier: r.budgetTier as BudgetTier,
    timeOfDay: r.timeOfDay as RoutineDTO["timeOfDay"],
    isDefault: r.isDefault,
    completions: r.completions,
    conversions: r.conversions,
    revenueCents: r.revenueCents,
    steps: r.steps.map((s) => ({
      id: s.id,
      position: s.position,
      stepName: s.stepName,
      slotLabel: s.slotLabel,
      instructions: s.instructions,
      timeOfDay: s.timeOfDay as RoutineStepDTO["timeOfDay"],
      isOptional: s.isOptional,
      shopifyProductId: s.shopifyProductId,
      shopifyVariantId: s.shopifyVariantId,
      productTitle: s.productTitle,
      productHandle: s.productHandle,
      productImageUrl: s.productImageUrl,
      productPriceCents: s.productPriceCents,
      currency: s.currency,
      alternativeIds: s.alternativeIds,
    })),
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));
}

export async function createRoutine(
  shop: string,
  input: Partial<RoutineDTO> & { title: string },
): Promise<RoutineDTO> {
  const slug = `${slugify(input.title)}-${Math.random().toString(36).slice(2, 6)}`;
  const steps: RoutineStepDTO[] = (input.steps ?? []).map((s, idx) => ({
    ...s,
    id: s.id || `st-${Date.now()}-${idx}`,
    position: idx,
  }));

  const created = await prisma.routine.create({
    data: {
      shop,
      title: input.title,
      slug,
      description: input.description ?? "",
      category: input.category ?? "skincare",
      templateId: input.templateId ?? "botanical-glow",
      status: input.status ?? "draft",
      goalTags: input.goalTags ?? [],
      budgetTier: input.budgetTier ?? "mid",
      timeOfDay: input.timeOfDay ?? "both",
      isDefault: Boolean(input.isDefault),
      steps: {
        create: steps.map((s) => ({
          shop,
          position: s.position,
          stepName: s.stepName,
          slotLabel: s.slotLabel || "Step",
          instructions: s.instructions || "",
          timeOfDay: s.timeOfDay || "both",
          isOptional: Boolean(s.isOptional),
          shopifyProductId: s.shopifyProductId,
          shopifyVariantId: s.shopifyVariantId,
          productTitle: s.productTitle,
          productHandle: s.productHandle,
          productImageUrl: s.productImageUrl,
          productPriceCents: s.productPriceCents || 0,
          currency: s.currency || "USD",
          alternativeIds: s.alternativeIds ?? [],
        })),
      },
    },
    include: { steps: { orderBy: { position: "asc" } } },
  });

  return {
    ...created,
    category: created.category as RoutineCategory,
    status: created.status as RoutineStatus,
    budgetTier: created.budgetTier as BudgetTier,
    timeOfDay: created.timeOfDay as RoutineDTO["timeOfDay"],
    steps: created.steps.map((s) => ({
      ...s,
      timeOfDay: s.timeOfDay as RoutineStepDTO["timeOfDay"],
    })),
    createdAt: created.createdAt.toISOString(),
    updatedAt: created.updatedAt.toISOString(),
  };
}

export async function updateRoutine(
  shop: string,
  routineId: string,
  patch: Partial<RoutineDTO>,
): Promise<RoutineDTO | null> {
  const existing = await prisma.routine.findFirst({ where: { id: routineId, shop } });
  if (!existing) return null;

  await prisma.$transaction(async (tx) => {
    await tx.routine.update({
      where: { id: routineId },
      data: {
        title: patch.title ?? existing.title,
        description: patch.description ?? existing.description,
        category: patch.category ?? existing.category,
        templateId: patch.templateId ?? existing.templateId,
        status: patch.status ?? existing.status,
        goalTags: patch.goalTags ?? existing.goalTags,
        budgetTier: patch.budgetTier ?? existing.budgetTier,
        timeOfDay: patch.timeOfDay ?? existing.timeOfDay,
        isDefault: patch.isDefault ?? existing.isDefault,
      },
    });

    if (patch.steps) {
      await tx.routineStep.deleteMany({ where: { routineId, shop } });
      if (patch.steps.length > 0) {
        await tx.routineStep.createMany({
          data: patch.steps.map((s, idx) => ({
            shop,
            routineId,
            position: idx,
            stepName: s.stepName,
            slotLabel: s.slotLabel || "Step",
            instructions: s.instructions || "",
            timeOfDay: s.timeOfDay || "both",
            isOptional: Boolean(s.isOptional),
            shopifyProductId: s.shopifyProductId,
            shopifyVariantId: s.shopifyVariantId,
            productTitle: s.productTitle,
            productHandle: s.productHandle,
            productImageUrl: s.productImageUrl,
            productPriceCents: s.productPriceCents || 0,
            currency: s.currency || "USD",
            alternativeIds: s.alternativeIds ?? [],
          })),
        });
      }
    }
  });

  const list = await listRoutines(shop);
  return list.find((r) => r.id === routineId) ?? null;
}

export async function duplicateRoutine(
  shop: string,
  routineId: string,
): Promise<RoutineDTO | null> {
  const list = await listRoutines(shop);
  const source = list.find((r) => r.id === routineId);
  if (!source) return null;

  return createRoutine(shop, {
    ...source,
    title: `${source.title} (Copy)`,
    status: "draft",
    isDefault: false,
    steps: source.steps.map((s, idx) => ({
      ...s,
      id: `st-copy-${Date.now()}-${idx}`,
      position: idx,
    })),
  });
}

export async function deleteRoutine(shop: string, routineId: string): Promise<boolean> {
  const deleted = await prisma.routine.deleteMany({ where: { id: routineId, shop } });
  return deleted.count > 0;
}

// =========================================================
// QUIZ QUESTIONS (Neon PostgreSQL)
// =========================================================
export async function listQuizQuestions(shop: string): Promise<QuizQuestionDTO[]> {
  let rows = await prisma.quizQuestion.findMany({
    where: { shop },
    orderBy: { position: "asc" },
  });

  // Seed initial editable quiz structure once for a new shop
  if (rows.length === 0) {
    await prisma.quizQuestion.createMany({
      data: DEMO_QUIZ_QUESTIONS.map((q, idx) => ({
        shop,
        position: idx,
        questionKey: q.questionKey,
        prompt: q.prompt,
        description: q.description || "",
        type: q.type,
        required: q.required,
        enabled: q.enabled,
        weight: q.weight,
        optionsJson: JSON.stringify(q.options ?? []),
      })),
      skipDuplicates: true,
    });

    rows = await prisma.quizQuestion.findMany({
      where: { shop },
      orderBy: { position: "asc" },
    });
  }

  return rows.map((q) => ({
    id: q.id,
    shop: q.shop,
    position: q.position,
    questionKey: q.questionKey,
    prompt: q.prompt,
    description: q.description,
    type: q.type as QuizQuestionDTO["type"],
    required: q.required,
    enabled: q.enabled,
    weight: q.weight,
    options: safeJsonParse(q.optionsJson, []),
  }));
}

export async function saveQuizQuestions(
  shop: string,
  questions: QuizQuestionDTO[],
): Promise<QuizQuestionDTO[]> {
  const normalized = questions.map((q, idx) => ({
    ...q,
    shop,
    position: idx,
    questionKey: q.questionKey || `q_${idx + 1}`,
  }));

  await prisma.$transaction(async (tx) => {
    await tx.quizQuestion.deleteMany({ where: { shop } });
    if (normalized.length > 0) {
      await tx.quizQuestion.createMany({
        data: normalized.map((q) => ({
          shop,
          position: q.position,
          questionKey: q.questionKey,
          prompt: q.prompt,
          description: q.description || "",
          type: q.type,
          required: q.required,
          enabled: q.enabled,
          weight: q.weight,
          optionsJson: JSON.stringify(q.options ?? []),
        })),
      });
    }
  });

  return listQuizQuestions(shop);
}

// =========================================================
// PRODUCT MAPPINGS (Real Shopify Products in Neon PostgreSQL)
// =========================================================
export async function listProductMappings(shop: string): Promise<ProductMappingDTO[]> {
  const rows = await prisma.productMapping.findMany({
    where: { shop },
    orderBy: [{ priority: "desc" }, { updatedAt: "desc" }],
  });

  return rows.map((p) => ({
    ...p,
    category: p.category as RoutineCategory,
    timeOfDay: p.timeOfDay as ProductMappingDTO["timeOfDay"],
    budgetTier: p.budgetTier as ProductMappingDTO["budgetTier"],
  }));
}

export async function upsertProductMapping(
  shop: string,
  input: Omit<ProductMappingDTO, "id"> & { id?: string },
): Promise<ProductMappingDTO> {
  const row = await prisma.productMapping.upsert({
    where: {
      shop_shopifyVariantId: { shop, shopifyVariantId: input.shopifyVariantId },
    },
    create: {
      shop,
      shopifyProductId: input.shopifyProductId,
      shopifyVariantId: input.shopifyVariantId,
      title: input.title,
      handle: input.handle,
      vendor: input.vendor,
      imageUrl: input.imageUrl,
      priceCents: input.priceCents,
      compareAtCents: input.compareAtCents,
      currency: input.currency || "USD",
      available: input.available,
      inventoryQuantity: input.inventoryQuantity,
      category: input.category,
      slotType: input.slotType,
      timeOfDay: input.timeOfDay,
      goals: input.goals,
      skinOrHairTypes: input.skinOrHairTypes,
      budgetTier: input.budgetTier,
      tags: input.tags,
      priority: input.priority,
      ruleNotes: input.ruleNotes,
      excludeIfTags: input.excludeIfTags,
    },
    update: {
      title: input.title,
      handle: input.handle,
      vendor: input.vendor,
      imageUrl: input.imageUrl,
      priceCents: input.priceCents,
      compareAtCents: input.compareAtCents,
      available: input.available,
      inventoryQuantity: input.inventoryQuantity,
      category: input.category,
      slotType: input.slotType,
      timeOfDay: input.timeOfDay,
      goals: input.goals,
      skinOrHairTypes: input.skinOrHairTypes,
      budgetTier: input.budgetTier,
      tags: input.tags,
      priority: input.priority,
      ruleNotes: input.ruleNotes,
      excludeIfTags: input.excludeIfTags,
    },
  });

  return {
    ...row,
    category: row.category as RoutineCategory,
    timeOfDay: row.timeOfDay as ProductMappingDTO["timeOfDay"],
    budgetTier: row.budgetTier as ProductMappingDTO["budgetTier"],
  };
}

export async function deleteProductMapping(shop: string, id: string): Promise<boolean> {
  const deleted = await prisma.productMapping.deleteMany({ where: { id, shop } });
  return deleted.count > 0;
}

// =========================================================
// SAVED CUSTOMER ROUTINES (Neon PostgreSQL)
// =========================================================
export async function listSavedRoutines(shop: string): Promise<SavedRoutineDTO[]> {
  const rows = await prisma.savedRoutine.findMany({
    where: { shop },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return rows.map((r) => ({
    id: r.id,
    shop: r.shop,
    shareToken: r.shareToken,
    customerName: r.customerName,
    customerEmail: r.customerEmail,
    routineTitle: r.routineTitle,
    category: r.category as RoutineCategory,
    budgetTier: r.budgetTier as BudgetTier,
    answers: safeJsonParse(r.answersJson, {}),
    amSteps: safeJsonParse(r.amStepsJson, []),
    pmSteps: safeJsonParse(r.pmStepsJson, []),
    totalPriceCents: r.totalPriceCents,
    currency: r.currency,
    addedToCart: r.addedToCart,
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function saveCustomerRoutine(
  shop: string,
  input: Omit<SavedRoutineDTO, "id" | "shop" | "shareToken" | "createdAt">,
): Promise<SavedRoutineDTO> {
  const shareToken = `rk-${Math.random().toString(36).slice(2, 10)}`;

  const row = await prisma.savedRoutine.create({
    data: {
      shop,
      shareToken,
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      routineTitle: input.routineTitle,
      category: input.category,
      budgetTier: input.budgetTier,
      answersJson: JSON.stringify(input.answers),
      amStepsJson: JSON.stringify(input.amSteps),
      pmStepsJson: JSON.stringify(input.pmSteps),
      totalPriceCents: input.totalPriceCents,
      currency: input.currency || "USD",
      addedToCart: input.addedToCart,
    },
  });

  return {
    ...input,
    id: row.id,
    shop: row.shop,
    shareToken: row.shareToken,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function findSharedRoutine(
  shareToken: string,
): Promise<SavedRoutineDTO | null> {
  const row = await prisma.savedRoutine.findUnique({ where: { shareToken } });
  if (!row) return null;

  return {
    id: row.id,
    shop: row.shop,
    shareToken: row.shareToken,
    customerName: row.customerName,
    customerEmail: row.customerEmail,
    routineTitle: row.routineTitle,
    category: row.category as RoutineCategory,
    budgetTier: row.budgetTier as BudgetTier,
    answers: safeJsonParse(row.answersJson, {}),
    amSteps: safeJsonParse(row.amStepsJson, []),
    pmSteps: safeJsonParse(row.pmStepsJson, []),
    totalPriceCents: row.totalPriceCents,
    currency: row.currency,
    addedToCart: row.addedToCart,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function deleteSavedRoutine(shop: string, id: string): Promise<boolean> {
  const deleted = await prisma.savedRoutine.deleteMany({ where: { id, shop } });
  return deleted.count > 0;
}

// =========================================================
// ANALYTICS (100% Real Data from Neon PostgreSQL)
// =========================================================
export async function recordAnalyticsEvent(
  shop: string,
  eventType: string,
  payload?: { routineId?: string; category?: string; valueCents?: number },
): Promise<void> {
  await prisma.analyticsEvent.create({
    data: {
      shop,
      eventType,
      routineId: payload?.routineId ?? null,
      category: payload?.category ?? null,
      valueCents: payload?.valueCents ?? 0,
    },
  });
}

export async function getAnalyticsOverview(shop: string): Promise<AnalyticsOverviewDTO> {
  const since = new Date();
  since.setDate(since.getDate() - 13);
  since.setHours(0, 0, 0, 0);

  const [routines, starts, completions, saves, cartAdds, revAgg, recentEvents] =
    await Promise.all([
      prisma.routine.findMany({
        where: { shop },
        include: { steps: true },
      }),
      prisma.analyticsEvent.count({ where: { shop, eventType: "quiz_start" } }),
      prisma.analyticsEvent.count({ where: { shop, eventType: "quiz_complete" } }),
      prisma.savedRoutine.count({ where: { shop } }),
      prisma.analyticsEvent.count({ where: { shop, eventType: "add_to_cart" } }),
      prisma.analyticsEvent.aggregate({
        where: { shop, eventType: "add_to_cart" },
        _sum: { valueCents: true },
      }),
      prisma.analyticsEvent.findMany({
        where: { shop, createdAt: { gte: since } },
        orderBy: { createdAt: "asc" },
      }),
    ]);

  const publishedCount = routines.filter((r) => r.status === "published").length;
  const totalRev = revAgg._sum.valueCents ?? 0;

  // Build real 14-day timeseries
  const dayBuckets = new Map<
    string,
    { date: string; quizzes: number; completions: number; cartAdds: number; revenue: number }
  >();
  for (let i = 0; i < 14; i++) {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    dayBuckets.set(key, { date: label, quizzes: 0, completions: 0, cartAdds: 0, revenue: 0 });
  }

  for (const ev of recentEvents) {
    const key = ev.createdAt.toISOString().slice(0, 10);
    const bucket = dayBuckets.get(key);
    if (!bucket) continue;
    if (ev.eventType === "quiz_start") bucket.quizzes += 1;
    if (ev.eventType === "quiz_complete") bucket.completions += 1;
    if (ev.eventType === "add_to_cart") {
      bucket.cartAdds += 1;
      bucket.revenue += Math.round(ev.valueCents / 100);
    }
  }

  // Real category breakdown from routines in Neon
  const categories = Object.keys(CATEGORY_LABELS) as RoutineCategory[];
  const categoryBreakdown = categories.map((cat) => {
    const catRoutines = routines.filter((r) => r.category === cat);
    return {
      name: CATEGORY_LABELS[cat],
      category: cat,
      routines: catRoutines.length,
      conversions: catRoutines.reduce((sum, r) => sum + r.conversions, 0),
      revenue: Math.round(
        catRoutines.reduce((sum, r) => sum + r.revenueCents, 0) / 100,
      ),
    };
  });

  // Top matched products aggregated from routine steps stored in Neon
  const productCounts = new Map<
    string,
    { title: string; category: string; selections: number; revenue: number }
  >();
  for (const r of routines) {
    for (const s of r.steps) {
      if (!s.productTitle) continue;
      const existing = productCounts.get(s.productTitle) ?? {
        title: s.productTitle,
        category: CATEGORY_LABELS[r.category as RoutineCategory] ?? r.category,
        selections: 0,
        revenue: 0,
      };
      existing.selections += 1;
      existing.revenue += Math.round((s.productPriceCents || 0) / 100);
      productCounts.set(s.productTitle, existing);
    }
  }

  const topProducts = Array.from(productCounts.values())
    .sort((a, b) => b.selections - a.selections)
    .slice(0, 5);

  return {
    isDemoMode: false,
    kpis: {
      quizStarts: starts,
      quizCompletions: completions,
      completionRate: starts > 0 ? Math.round((completions / starts) * 1000) / 10 : 0,
      savedRoutines: saves,
      addToCartRate:
        completions > 0 ? Math.round((cartAdds / completions) * 1000) / 10 : 0,
      attributedRevenueCents: totalRev,
      avgRoutineValueCents: cartAdds > 0 ? Math.round(totalRev / cartAdds) : 0,
      activePublishedRoutines: publishedCount,
    },
    timeseries: Array.from(dayBuckets.values()),
    categoryBreakdown,
    topProducts,
  };
}
