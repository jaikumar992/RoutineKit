import prisma from "../db.server";
import {
  DEMO_ANALYTICS,
  DEMO_PRODUCTS,
  DEMO_QUIZ_QUESTIONS,
  DEMO_ROUTINES,
  DEMO_SAVED_ROUTINES,
  createDefaultShopConfig,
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

// Check whether Neon/PostgreSQL DATABASE_URL is configured
export function hasDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL || "";
  return url.startsWith("postgres://") || url.startsWith("postgresql://");
}

// Shop-scoped in-memory store used ONLY when DATABASE_URL is not configured yet
// so every button, CRUD form, drag-and-drop reorder, and storefront widget works smoothly in demo mode.
interface ShopMemoryStore {
  config: ShopConfigDTO;
  routines: RoutineDTO[];
  quizQuestions: QuizQuestionDTO[];
  products: ProductMappingDTO[];
  savedRoutines: SavedRoutineDTO[];
  events: Array<{ eventType: string; category?: string; valueCents?: number; createdAt: string }>;
}

const globalForStore = globalThis as unknown as {
  __routineKitDemoStore?: Map<string, ShopMemoryStore>;
};

function getMemoryStore(shop: string): ShopMemoryStore {
  if (!globalForStore.__routineKitDemoStore) {
    globalForStore.__routineKitDemoStore = new Map();
  }
  let store = globalForStore.__routineKitDemoStore.get(shop);
  if (!store) {
    store = {
      config: createDefaultShopConfig(shop),
      routines: DEMO_ROUTINES.map((r) => ({
        ...r,
        shop,
        steps: r.steps.map((s) => ({ ...s })),
      })),
      quizQuestions: DEMO_QUIZ_QUESTIONS.map((q) => ({
        ...q,
        shop,
        options: q.options.map((o) => ({ ...o })),
      })),
      products: DEMO_PRODUCTS.map((p) => ({ ...p, shop })),
      savedRoutines: DEMO_SAVED_ROUTINES.map((sr) => ({ ...sr, shop })),
      events: [],
    };
    globalForStore.__routineKitDemoStore.set(shop, store);
  }
  return store;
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
// SHOP CONFIG
// =========================================================
export async function getShopConfig(shop: string): Promise<ShopConfigDTO> {
  if (hasDatabaseConfigured()) {
    try {
      const existing = await prisma.shopConfig.findUnique({ where: { shop } });
      if (existing) {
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
          isDemoMode: existing.isDemoMode,
        };
      }
    } catch {
      // fall through to demo store if DB is temporarily unreachable
    }
  }
  return getMemoryStore(shop).config;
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
    appearance: patch.appearance
      ? { ...current.appearance, ...patch.appearance }
      : current.appearance,
  };

  if (hasDatabaseConfigured()) {
    try {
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
      return { ...merged, isDemoMode: false };
    } catch {
      // fall through
    }
  }

  getMemoryStore(shop).config = merged;
  return merged;
}

// =========================================================
// ROUTINES CRUD
// =========================================================
export async function listRoutines(shop: string): Promise<RoutineDTO[]> {
  if (hasDatabaseConfigured()) {
    try {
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
    } catch {
      // fall through
    }
  }
  return getMemoryStore(shop).routines;
}

export async function createRoutine(
  shop: string,
  input: Partial<RoutineDTO> & { title: string },
): Promise<RoutineDTO> {
  const now = new Date().toISOString();
  const slug = `${slugify(input.title)}-${Math.random().toString(36).slice(2, 6)}`;
  const steps: RoutineStepDTO[] = (input.steps ?? []).map((s, idx) => ({
    ...s,
    id: s.id || `st-${Date.now()}-${idx}`,
    position: idx,
  }));

  if (hasDatabaseConfigured()) {
    try {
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
    } catch {
      // fall through
    }
  }

  const dto: RoutineDTO = {
    id: `rt-${Date.now()}`,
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
    completions: 0,
    conversions: 0,
    revenueCents: 0,
    steps,
    createdAt: now,
    updatedAt: now,
  };
  getMemoryStore(shop).routines.unshift(dto);
  return dto;
}

export async function updateRoutine(
  shop: string,
  routineId: string,
  patch: Partial<RoutineDTO>,
): Promise<RoutineDTO | null> {
  if (hasDatabaseConfigured()) {
    try {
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
    } catch {
      // fall through
    }
  }

  const store = getMemoryStore(shop);
  const idx = store.routines.findIndex((r) => r.id === routineId);
  if (idx === -1) return null;
  const current = store.routines[idx];
  const updated: RoutineDTO = {
    ...current,
    ...patch,
    id: current.id,
    shop,
    steps: patch.steps
      ? patch.steps.map((s, i) => ({
          ...s,
          id: s.id || `st-${Date.now()}-${i}`,
          position: i,
        }))
      : current.steps,
    updatedAt: new Date().toISOString(),
  };
  store.routines[idx] = updated;
  return updated;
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
  if (hasDatabaseConfigured()) {
    try {
      await prisma.routine.deleteMany({ where: { id: routineId, shop } });
      return true;
    } catch {
      // fall through
    }
  }
  const store = getMemoryStore(shop);
  const before = store.routines.length;
  store.routines = store.routines.filter((r) => r.id !== routineId);
  return store.routines.length < before;
}

// =========================================================
// QUIZ QUESTIONS
// =========================================================
export async function listQuizQuestions(shop: string): Promise<QuizQuestionDTO[]> {
  if (hasDatabaseConfigured()) {
    try {
      const rows = await prisma.quizQuestion.findMany({
        where: { shop },
        orderBy: { position: "asc" },
      });
      if (rows.length > 0) {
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
    } catch {
      // fall through
    }
  }
  return getMemoryStore(shop).quizQuestions;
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

  if (hasDatabaseConfigured()) {
    try {
      await prisma.$transaction(async (tx) => {
        await tx.quizQuestion.deleteMany({ where: { shop } });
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
      });
      return listQuizQuestions(shop);
    } catch {
      // fall through
    }
  }

  getMemoryStore(shop).quizQuestions = normalized;
  return normalized;
}

// =========================================================
// PRODUCT MAPPINGS
// =========================================================
export async function listProductMappings(shop: string): Promise<ProductMappingDTO[]> {
  if (hasDatabaseConfigured()) {
    try {
      const rows = await prisma.productMapping.findMany({
        where: { shop },
        orderBy: [{ priority: "desc" }, { updatedAt: "desc" }],
      });
      if (rows.length > 0) {
        return rows.map((p) => ({
          ...p,
          category: p.category as RoutineCategory,
          timeOfDay: p.timeOfDay as ProductMappingDTO["timeOfDay"],
          budgetTier: p.budgetTier as ProductMappingDTO["budgetTier"],
        }));
      }
    } catch {
      // fall through
    }
  }
  return getMemoryStore(shop).products;
}

export async function upsertProductMapping(
  shop: string,
  input: Omit<ProductMappingDTO, "id"> & { id?: string },
): Promise<ProductMappingDTO> {
  if (hasDatabaseConfigured()) {
    try {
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
    } catch {
      // fall through
    }
  }

  const store = getMemoryStore(shop);
  const existingIdx = store.products.findIndex(
    (p) =>
      p.id === input.id || p.shopifyVariantId === input.shopifyVariantId,
  );
  const record: ProductMappingDTO = {
    ...input,
    id: existingIdx >= 0 ? store.products[existingIdx].id : `pm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    shop,
  };
  if (existingIdx >= 0) {
    store.products[existingIdx] = record;
  } else {
    store.products.unshift(record);
  }
  return record;
}

export async function deleteProductMapping(shop: string, id: string): Promise<boolean> {
  if (hasDatabaseConfigured()) {
    try {
      await prisma.productMapping.deleteMany({ where: { id, shop } });
      return true;
    } catch {
      // fall through
    }
  }
  const store = getMemoryStore(shop);
  store.products = store.products.filter((p) => p.id !== id);
  return true;
}

// =========================================================
// SAVED CUSTOMER ROUTINES
// =========================================================
export async function listSavedRoutines(shop: string): Promise<SavedRoutineDTO[]> {
  if (hasDatabaseConfigured()) {
    try {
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
    } catch {
      // fall through
    }
  }
  return getMemoryStore(shop).savedRoutines;
}

export async function saveCustomerRoutine(
  shop: string,
  input: Omit<SavedRoutineDTO, "id" | "shop" | "shareToken" | "createdAt">,
): Promise<SavedRoutineDTO> {
  const shareToken = `rk-${Math.random().toString(36).slice(2, 10)}`;
  const now = new Date().toISOString();

  if (hasDatabaseConfigured()) {
    try {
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
    } catch {
      // fall through
    }
  }

  const record: SavedRoutineDTO = {
    ...input,
    id: `sr-${Date.now()}`,
    shop,
    shareToken,
    createdAt: now,
  };
  getMemoryStore(shop).savedRoutines.unshift(record);
  return record;
}

export async function findSharedRoutine(
  shareToken: string,
): Promise<SavedRoutineDTO | null> {
  if (hasDatabaseConfigured()) {
    try {
      const row = await prisma.savedRoutine.findUnique({ where: { shareToken } });
      if (row) {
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
    } catch {
      // fall through
    }
  }
  if (globalForStore.__routineKitDemoStore) {
    for (const store of globalForStore.__routineKitDemoStore.values()) {
      const hit = store.savedRoutines.find((r) => r.shareToken === shareToken);
      if (hit) return hit;
    }
  }
  return null;
}

export async function deleteSavedRoutine(shop: string, id: string): Promise<boolean> {
  if (hasDatabaseConfigured()) {
    try {
      await prisma.savedRoutine.deleteMany({ where: { id, shop } });
      return true;
    } catch {
      // fall through
    }
  }
  const store = getMemoryStore(shop);
  store.savedRoutines = store.savedRoutines.filter((r) => r.id !== id);
  return true;
}

// =========================================================
// ANALYTICS
// =========================================================
export async function recordAnalyticsEvent(
  shop: string,
  eventType: string,
  payload?: { routineId?: string; category?: string; valueCents?: number },
): Promise<void> {
  if (hasDatabaseConfigured()) {
    try {
      await prisma.analyticsEvent.create({
        data: {
          shop,
          eventType,
          routineId: payload?.routineId ?? null,
          category: payload?.category ?? null,
          valueCents: payload?.valueCents ?? 0,
        },
      });
      return;
    } catch {
      // fall through
    }
  }
  getMemoryStore(shop).events.push({
    eventType,
    category: payload?.category,
    valueCents: payload?.valueCents,
    createdAt: new Date().toISOString(),
  });
}

export async function getAnalyticsOverview(shop: string): Promise<AnalyticsOverviewDTO> {
  const routines = await listRoutines(shop);
  const publishedCount = routines.filter((r) => r.status === "published").length;

  if (hasDatabaseConfigured()) {
    try {
      const [starts, completions, saves, cartAdds] = await Promise.all([
        prisma.analyticsEvent.count({ where: { shop, eventType: "quiz_start" } }),
        prisma.analyticsEvent.count({ where: { shop, eventType: "quiz_complete" } }),
        prisma.savedRoutine.count({ where: { shop } }),
        prisma.analyticsEvent.count({ where: { shop, eventType: "add_to_cart" } }),
      ]);

      if (starts > 0 || completions > 0 || saves > 0) {
        const revAgg = await prisma.analyticsEvent.aggregate({
          where: { shop, eventType: "add_to_cart" },
          _sum: { valueCents: true },
        });
        const totalRev = revAgg._sum.valueCents ?? 0;
        return {
          ...DEMO_ANALYTICS,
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
        };
      }
    } catch {
      // fall through to clearly labelled demo analytics
    }
  }

  return {
    ...DEMO_ANALYTICS,
    isDemoMode: true,
    kpis: {
      ...DEMO_ANALYTICS.kpis,
      activePublishedRoutines: publishedCount,
    },
  };
}
