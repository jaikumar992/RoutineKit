import { useMemo, useState } from "react";
import { Link, useFetcher, useLoaderData } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Crown,
  Lock,
  Moon,
  PackageOpen,
  Rocket,
  Search,
  ShoppingBag,
  Sparkles,
  Sun,
} from "lucide-react";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import {
  createRoutine,
  getShopConfig,
  listRoutines,
  saveQuizQuestions,
  updateRoutine,
  updateShopConfig,
  upsertProductMapping,
} from "../lib/db-service.server";
import {
  fetchShopifyProducts,
  inferSlotFromProduct,
  inferTimeOfDayFromSlot,
  toProductMappingInput,
  type ShopifyFetchedProduct,
} from "../lib/shopify-products.server";
import { getShopBillingStatus } from "../lib/billing.server";
import { buildThemeEditorDeepLink, isTemplateAllowed } from "../lib/plans";
import {
  CATEGORY_PRESETS,
  getCategoryPreset,
  getCategoryPresetByTemplate,
  scoreSuggestedProduct,
} from "../data/category-presets";
import { getTemplateById } from "../data/templates";
import { formatMoney } from "../data/demo-data";
import type { BudgetTier, RoutineCategory, RoutineStepDTO } from "../types/routine";
import adminCss from "../styles/admin.css?url";

export const links = () => [{ rel: "stylesheet", href: adminCss }];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session, billing } = await authenticate.admin(request);
  const shop = session.shop;
  const url = new URL(request.url);
  const editId = url.searchParams.get("id");
  const templateParam = url.searchParams.get("template");

  const [fetched, routines, config, billingStatus] = await Promise.all([
    fetchShopifyProducts(admin, 100),
    listRoutines(shop),
    getShopConfig(shop),
    getShopBillingStatus(billing, shop),
  ]);

  const existingRoutine = editId
    ? routines.find((r) => r.id === editId) ?? null
    : null;

  let initialCategory: RoutineCategory = "skincare";
  let initialTemplateId = "botanical-glow";

  if (existingRoutine) {
    initialCategory = existingRoutine.category;
    initialTemplateId = existingRoutine.templateId;
  } else if (templateParam) {
    const preset = getCategoryPresetByTemplate(templateParam);
    initialCategory = preset.category;
    initialTemplateId = preset.templateId;
  }

  const initialBrandColor =
    config.appearance?.primaryColor || getTemplateById(initialTemplateId).appearance.primaryColor;

  const selectedVariantIds = existingRoutine
    ? existingRoutine.steps
        .map((s) => s.shopifyVariantId)
        .filter((v): v is string => Boolean(v))
    : [];

  return {
    shop,
    products: fetched.products,
    productsError: fetched.error,
    existingRoutine,
    initialCategory,
    initialTemplateId,
    initialBrandColor,
    initialSelectedVariantIds: selectedVariantIds,
    routinesCount: routines.length,
    planId: billingStatus.planId,
    planName: billingStatus.plan.name,
    isDemoPlanActive: billingStatus.isDemoPlanActive,
    themeEditorUrl: buildThemeEditorDeepLink(shop, process.env.SHOPIFY_API_KEY),
    limits: {
      maxRoutines: Number.isFinite(billingStatus.plan.maxRoutines)
        ? billingStatus.plan.maxRoutines
        : null,
      maxProducts: Number.isFinite(billingStatus.plan.maxProducts)
        ? billingStatus.plan.maxProducts
        : null,
      allowedTemplateIds: billingStatus.plan.allowedTemplateIds,
      allowBrandCustomization: billingStatus.plan.allowBrandCustomization,
      allowProductSwap: billingStatus.plan.allowProductSwap,
      removeBranding: billingStatus.plan.removeBranding,
    },
  };
};

interface PublishPayload {
  existingRoutineId: string | null;
  category: RoutineCategory;
  templateId: string;
  title: string;
  primaryGoal: string;
  profileType: string;
  budgetTier: BudgetTier;
  brandColor: string;
  status: "published" | "draft";
  selectedItems: Array<{
    shopifyProductId: string;
    shopifyVariantId: string;
  }>;
}

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session, billing } = await authenticate.admin(request);
  const shop = session.shop;
  const formData = await request.formData();
  const raw = String(formData.get("payload") || "{}");

  let payload: PublishPayload;
  try {
    payload = JSON.parse(raw) as PublishPayload;
  } catch {
    return { ok: false, error: "Invalid form submission." };
  }

  // Server-side plan enforcement (never trust client checks alone)
  const [billingStatus, existingRoutines] = await Promise.all([
    getShopBillingStatus(billing, shop),
    listRoutines(shop),
  ]);
  const { plan, planId } = billingStatus;

  if (!payload.existingRoutineId && existingRoutines.length >= plan.maxRoutines) {
    return {
      ok: false,
      error: `Your ${plan.name} plan allows up to ${plan.maxRoutines} routine${plan.maxRoutines === 1 ? "" : "s"}. Upgrade to create more.`,
    };
  }

  if (!isTemplateAllowed(planId, payload.templateId)) {
    return {
      ok: false,
      error: `This template requires the Basic or Pro plan.`,
    };
  }

  if (payload.selectedItems.length === 0) {
    return { ok: false, error: "Please select at least 1 Shopify product." };
  }

  if (payload.selectedItems.length > plan.maxProducts) {
    return {
      ok: false,
      error: `Your ${plan.name} plan supports up to ${plan.maxProducts} selected products. Upgrade to add more.`,
    };
  }

  // Re-fetch authoritative product data from Shopify Admin GraphQL API
  const { products: liveProducts, error: fetchError } = await fetchShopifyProducts(admin, 100);
  if (fetchError) {
    return { ok: false, error: `Could not verify Shopify products: ${fetchError}` };
  }

  const preset = getCategoryPreset(payload.category);
  const template = getTemplateById(payload.templateId);

  const steps: RoutineStepDTO[] = [];
  for (let i = 0; i < payload.selectedItems.length; i++) {
    const sel = payload.selectedItems[i];
    const prod = liveProducts.find((p) => p.shopifyProductId === sel.shopifyProductId);
    if (!prod) continue;
    const variant =
      prod.variants.find((v) => v.id === sel.shopifyVariantId) ?? prod.variants[0];

    // Upsert real Shopify product into Neon PostgreSQL ProductMapping
    await upsertProductMapping(
      shop,
      toProductMappingInput(shop, prod, {
        category: payload.category,
        goals: [payload.primaryGoal],
        skinOrHairTypes: [payload.profileType],
        priority: 90 - Math.min(i * 2, 30),
        shopifyVariantId: variant.id,
        priceCents: variant.priceCents,
        available: variant.available,
        inventoryQuantity: variant.inventoryQuantity,
      }),
    );

    const slot = inferSlotFromProduct(prod);
    const tod = inferTimeOfDayFromSlot(slot);
    const blueprint =
      preset.slotBlueprint.find((b) => b.slotType === slot) ??
      preset.slotBlueprint[i % preset.slotBlueprint.length];

    steps.push({
      id: `st-${Date.now()}-${i}`,
      position: i,
      stepName: blueprint?.stepName || prod.title,
      slotLabel: blueprint?.slotLabel || slot,
      instructions: blueprint?.instructions || `Use as directed for your ${preset.label.toLowerCase()} routine.`,
      timeOfDay: tod,
      isOptional: false,
      shopifyProductId: prod.shopifyProductId,
      shopifyVariantId: variant.id,
      productTitle: prod.title,
      productHandle: prod.handle,
      productImageUrl: prod.imageUrl,
      productPriceCents: variant.priceCents,
      currency: "USD",
      alternativeIds: [],
    });
  }

  if (steps.length === 0) {
    return { ok: false, error: "Selected Shopify products could not be verified." };
  }

  // Save/update Routine in Neon PostgreSQL
  const routineTitle = payload.title.trim() || preset.defaultTitle;
  const saved = payload.existingRoutineId
    ? await updateRoutine(shop, payload.existingRoutineId, {
        title: routineTitle,
        description: `Automatically generated ${preset.label.toLowerCase()} routine targeting ${payload.primaryGoal}.`,
        category: payload.category,
        templateId: template.id,
        status: payload.status,
        goalTags: [payload.primaryGoal],
        budgetTier: payload.budgetTier,
        timeOfDay: "both",
        steps,
      })
    : await createRoutine(shop, {
        title: routineTitle,
        description: `Automatically generated ${preset.label.toLowerCase()} routine targeting ${payload.primaryGoal}.`,
        category: payload.category,
        templateId: template.id,
        status: payload.status,
        goalTags: [payload.primaryGoal],
        budgetTier: payload.budgetTier,
        timeOfDay: "both",
        isDefault: existingRoutines.length === 0,
        steps,
      });

  // Auto-generate customer-facing quiz questions for the storefront widget
  const autoQuestions = preset.questions.map((q, idx) => ({
    id: `auto-${preset.category}-${q.key}`,
    shop,
    position: idx,
    questionKey: q.key === "primaryGoal" ? "goals" : q.key,
    prompt: q.label,
    description: q.helper,
    type: (q.key === "budgetTier" ? "budget" : "single") as "single" | "budget",
    required: true,
    enabled: true,
    weight: idx === 0 ? 45 : idx === 1 ? 35 : 20,
    options: q.options.map((opt) => ({
      id: `${q.key}-${opt.value}`,
      label: opt.label,
      value: opt.value,
    })),
  }));
  await saveQuizQuestions(shop, autoQuestions);

  // Sync active template & brand color (only apply custom brand color on Basic/Pro)
  const effectiveColor = plan.allowBrandCustomization
    ? payload.brandColor || template.appearance.primaryColor
    : template.appearance.primaryColor;

  await updateShopConfig(shop, {
    activeTemplateId: template.id,
    allowProductSwap: plan.allowProductSwap,
    appearance: {
      ...template.appearance,
      primaryColor: effectiveColor,
    },
  });

  return {
    ok: true,
    routineId: saved?.id ?? null,
    status: payload.status,
    message:
      payload.status === "published"
        ? `"${routineTitle}" is now live with ${steps.length} real Shopify product${steps.length === 1 ? "" : "s"}!`
        : `"${routineTitle}" saved as draft.`,
  };
};

const WIZARD_STEPS = [
  { num: 1, title: "Category", sub: "Pick routine type" },
  { num: 2, title: "Questions", sub: "Quick preferences" },
  { num: 3, title: "Products", sub: "Real Shopify catalog" },
  { num: 4, title: "Review & Publish", sub: "Live preview" },
];

export default function RoutineBuilderWizard() {
  const data = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();

  const [step, setStep] = useState(1);
  const [category, setCategory] = useState<RoutineCategory>(data.initialCategory);
  const preset = useMemo(() => getCategoryPreset(category), [category]);
  const template = useMemo(() => getTemplateById(preset.templateId), [preset]);

  const [routineTitle, setRoutineTitle] = useState(
    data.existingRoutine?.title ?? preset.defaultTitle,
  );
  const [primaryGoal, setPrimaryGoal] = useState(
    data.existingRoutine?.goalTags?.[0] ?? preset.questions[0].options[0].value,
  );
  const [profileType, setProfileType] = useState(
    preset.questions[1].options[0].value,
  );
  const [budgetTier, setBudgetTier] = useState<BudgetTier>(
    data.existingRoutine?.budgetTier ?? "mid",
  );
  const [brandColor, setBrandColor] = useState(data.initialBrandColor);

  const [search, setSearch] = useState("");
  const [selectedMap, setSelectedMap] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const p of data.products) {
      const hit = p.variants.find((v) => data.initialSelectedVariantIds.includes(v.id));
      if (hit) initial[p.shopifyProductId] = hit.id;
    }
    return initial;
  });
  const [previewTime, setPreviewTime] = useState<"am" | "pm">("am");

  const isLimitReached =
    !data.existingRoutine &&
    data.limits.maxRoutines !== null &&
    data.routinesCount >= data.limits.maxRoutines;

  const isTemplateLocked = !data.limits.allowedTemplateIds.includes(preset.templateId);

  const selectedCount = Object.keys(selectedMap).length;

  const scoredProducts = useMemo(() => {
    return data.products
      .map((p) => ({
        product: p,
        match: scoreSuggestedProduct(p, category, {
          primaryGoal,
          profileType,
          budgetTier,
        }),
      }))
      .filter(({ product }) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          product.title.toLowerCase().includes(q) ||
          product.productType.toLowerCase().includes(q) ||
          product.tags.some((t) => t.toLowerCase().includes(q)) ||
          product.collections.some((c) => c.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.match.score - a.match.score);
  }, [data.products, category, primaryGoal, profileType, budgetTier, search]);

  const handleCategorySelect = (cat: RoutineCategory) => {
    const nextPreset = getCategoryPreset(cat);
    setCategory(cat);
    if (!data.existingRoutine) {
      setRoutineTitle(nextPreset.defaultTitle);
    }
    setPrimaryGoal(nextPreset.questions[0].options[0].value);
    setProfileType(nextPreset.questions[1].options[0].value);
    setBrandColor(getTemplateById(nextPreset.templateId).appearance.primaryColor);
  };

  const toggleProduct = (product: ShopifyFetchedProduct) => {
    setSelectedMap((prev) => {
      if (prev[product.shopifyProductId]) {
        const next = { ...prev };
        delete next[product.shopifyProductId];
        return next;
      }
      if (
        data.limits.maxProducts !== null &&
        Object.keys(prev).length >= data.limits.maxProducts
      ) {
        return prev;
      }
      return {
        ...prev,
        [product.shopifyProductId]: product.shopifyVariantId,
      };
    });
  };

  const setProductVariant = (productId: string, variantId: string) => {
    setSelectedMap((prev) => ({ ...prev, [productId]: variantId }));
  };

  const autoPickSuggested = () => {
    const maxAllowed = data.limits.maxProducts ?? 6;
    const picks: Record<string, string> = {};
    for (const item of scoredProducts.slice(0, Math.min(4, maxAllowed))) {
      picks[item.product.shopifyProductId] = item.product.shopifyVariantId;
    }
    setSelectedMap(picks);
  };

  const selectedList = useMemo(() => {
    return Object.entries(selectedMap)
      .map(([productId, variantId]) => {
        const product = data.products.find((p) => p.shopifyProductId === productId);
        if (!product) return null;
        const variant =
          product.variants.find((v) => v.id === variantId) ?? product.variants[0];
        return { product, variant };
      })
      .filter(Boolean) as Array<{
      product: ShopifyFetchedProduct;
      variant: ShopifyFetchedProduct["variants"][number];
    }>;
  }, [selectedMap, data.products]);

  const totalPriceCents = selectedList.reduce((sum, x) => sum + x.variant.priceCents, 0);

  const submitRoutine = (status: "published" | "draft") => {
    const payload: PublishPayload = {
      existingRoutineId: data.existingRoutine?.id ?? null,
      category,
      templateId: template.id,
      title: routineTitle,
      primaryGoal,
      profileType,
      budgetTier,
      brandColor,
      status,
      selectedItems: selectedList.map((item) => ({
        shopifyProductId: item.product.shopifyProductId,
        shopifyVariantId: item.variant.id,
      })),
    };
    fetcher.submit({ payload: JSON.stringify(payload) }, { method: "post" });
  };

  const effectivePreviewColor = data.limits.allowBrandCustomization
    ? brandColor
    : template.appearance.primaryColor;

  return (
    <div className="rk-adm-wrap">
      <div className="rk-adm-hero">
        <div>
          <h1 className="rk-adm-title">
            {data.existingRoutine ? "Edit Routine" : "Automatic Routine Builder"}
          </h1>
          <p className="rk-adm-sub">
            Four guided steps — RoutineKit automatically builds your quiz, steps, and recommendations.
          </p>
        </div>
        <Link to="/app" className="rk-btn rk-btn-secondary">
          <ArrowLeft size={14} /> Back to Dashboard
        </Link>
      </div>

      {isLimitReached && (
        <div className="rk-adm-notice is-warn">
          <span>
            You have reached the routine limit on the <strong>{data.planName}</strong> plan.
          </span>
          <Link to="/app/plans" className="rk-btn rk-btn-primary rk-btn-sm">
            <Crown size={13} /> Upgrade Plan
          </Link>
        </div>
      )}

      {fetcher.data?.ok && (
        <div className="rk-adm-notice is-success" style={{ flexWrap: "wrap" }}>
          <span>{fetcher.data.message}</span>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <a
              href={data.themeEditorUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rk-btn rk-btn-primary rk-btn-sm"
            >
              Add to Storefront
            </a>
            <Link to="/app" className="rk-btn rk-btn-secondary rk-btn-sm">
              View on Dashboard
            </Link>
          </div>
        </div>
      )}

      {fetcher.data && !fetcher.data.ok && fetcher.data.error && (
        <div className="rk-adm-notice is-error">
          <span>{fetcher.data.error}</span>
          <Link to="/app/plans" className="rk-btn rk-btn-secondary rk-btn-sm">
            View Plans
          </Link>
        </div>
      )}

      {/* 4-Step Progress Bar */}
      <div className="rk-stepper">
        {WIZARD_STEPS.map((s) => (
          <button
            key={s.num}
            type="button"
            className={`rk-step-pill ${step === s.num ? "is-active" : ""} ${
              step > s.num ? "is-done" : ""
            }`}
            onClick={() => setStep(s.num)}
          >
            <span className="rk-step-num">
              {step > s.num ? <Check size={14} /> : s.num}
            </span>
            <span className="rk-step-label">
              <strong>{s.title}</strong>
              <span>{s.sub}</span>
            </span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* STEP 1: Select Category */}
        {step === 1 && (
          <motion.div
            key="step-1"
            className="rk-card"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <div className="rk-card-header">
              <div>
                <h2 className="rk-card-title" style={{ fontSize: 18 }}>
                  Step 1 — Choose your routine category
                </h2>
                <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--rk-ink-muted)" }}>
                  Each category automatically applies matching questions, colors, and product suggestions.
                </p>
              </div>
            </div>

            <div className="rk-cat-grid">
              {CATEGORY_PRESETS.map((item) => {
                const isSelected = category === item.category;
                const locked = !data.limits.allowedTemplateIds.includes(item.templateId);
                return (
                  <button
                    key={item.category}
                    type="button"
                    className={`rk-cat-card ${isSelected ? "is-selected" : ""}`}
                    onClick={() => handleCategorySelect(item.category)}
                  >
                    <div className="rk-cat-img">
                      <img src={item.image} alt={item.label} />
                      {isSelected && (
                        <span className="rk-cat-check">
                          <Check size={15} />
                        </span>
                      )}
                      {locked && (
                        <span className="rk-tmpl-lock" style={{ right: isSelected ? 46 : 10 }}>
                          <Lock size={11} /> Basic+
                        </span>
                      )}
                    </div>
                    <div className="rk-cat-info">
                      <strong>{item.label}</strong>
                      <span>{item.tagline}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="rk-wizard-footer">
              <span style={{ fontSize: 13, color: "var(--rk-ink-muted)" }}>
                Selected template: <strong>{preset.templateName}</strong>
                {isTemplateLocked && " (Upgrade to Basic to publish this template)"}
              </span>
              <button
                type="button"
                className="rk-btn rk-btn-primary"
                onClick={() => setStep(2)}
              >
                Next: Preferences <ArrowRight size={15} />
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 2: Predefined Category Questions (Dropdowns only) */}
        {step === 2 && (
          <motion.div
            key="step-2"
            className="rk-card"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <div className="rk-card-header">
              <div>
                <h2 className="rk-card-title" style={{ fontSize: 18 }}>
                  Step 2 — Quick {preset.label} preferences
                </h2>
                <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--rk-ink-muted)" }}>
                  Predefined questions tailored for {preset.label}. No manual quiz setup required.
                </p>
              </div>
              <span className="rk-badge rk-badge-sage">{preset.templateName}</span>
            </div>

            <div className="rk-grid-2" style={{ marginTop: 8 }}>
              <div className="rk-field" style={{ gridColumn: "1 / -1" }}>
                <label className="rk-label" htmlFor="routine-title">
                  Routine Name
                </label>
                <input
                  id="routine-title"
                  className="rk-input"
                  value={routineTitle}
                  onChange={(e) => setRoutineTitle(e.target.value)}
                  placeholder={preset.defaultTitle}
                />
              </div>

              {preset.questions.map((q) => {
                const value =
                  q.key === "primaryGoal"
                    ? primaryGoal
                    : q.key === "profileType"
                      ? profileType
                      : budgetTier;
                const onChange = (val: string) => {
                  if (q.key === "primaryGoal") setPrimaryGoal(val);
                  else if (q.key === "profileType") setProfileType(val);
                  else setBudgetTier(val as BudgetTier);
                };

                return (
                  <div key={q.key} className="rk-field">
                    <label className="rk-label" htmlFor={`q-${q.key}`}>
                      {q.label}
                    </label>
                    <select
                      id={`q-${q.key}`}
                      className="rk-select"
                      value={value}
                      onChange={(e) => onChange(e.target.value)}
                    >
                      {q.options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <small style={{ display: "block", marginTop: 5, fontSize: 12, color: "var(--rk-ink-muted)" }}>
                      {q.helper}
                    </small>
                  </div>
                );
              })}
            </div>

            <div className="rk-wizard-footer">
              <button type="button" className="rk-btn rk-btn-secondary" onClick={() => setStep(1)}>
                <ArrowLeft size={14} /> Back
              </button>
              <button type="button" className="rk-btn rk-btn-primary" onClick={() => setStep(3)}>
                Next: Select Products <ArrowRight size={15} />
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 3: Real Shopify Product Selection */}
        {step === 3 && (
          <motion.div
            key="step-3"
            className="rk-card"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <div className="rk-card-header" style={{ flexWrap: "wrap" }}>
              <div>
                <h2 className="rk-card-title" style={{ fontSize: 18 }}>
                  Step 3 — Select Shopify products ({selectedCount}
                  {data.limits.maxProducts !== null ? ` / ${data.limits.maxProducts}` : ""} selected)
                </h2>
                <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--rk-ink-muted)" }}>
                  Live products fetched from your Shopify store and ranked by relevance to {preset.label}.
                </p>
              </div>
              {data.products.length > 0 && (
                <button
                  type="button"
                  className="rk-btn rk-btn-secondary rk-btn-sm"
                  onClick={autoPickSuggested}
                >
                  <Sparkles size={14} /> Auto-Select Suggested
                </button>
              )}
            </div>

            {data.productsError && (
              <div className="rk-adm-notice is-error">
                <span>Shopify product fetch error: {data.productsError}</span>
              </div>
            )}

            {data.products.length === 0 ? (
              <div className="rk-empty-hero">
                <div className="rk-empty-icon">
                  <PackageOpen size={24} />
                </div>
                <h3 style={{ margin: 0, color: "var(--rk-forest)" }}>
                  No Shopify products found yet
                </h3>
                <p style={{ margin: 0, fontSize: 13.5, color: "var(--rk-ink-muted)", maxWidth: 420 }}>
                  Add products in your Shopify Admin first, then refresh this page.
                  RoutineKit only uses real products and variant IDs from your store.
                </p>
              </div>
            ) : (
              <>
                <div style={{ position: "relative", marginBottom: 16 }}>
                  <Search
                    size={15}
                    style={{
                      position: "absolute",
                      left: 12,
                      top: "50%",
                      transform: "translateY(-50%)",
                      color: "var(--rk-ink-muted)",
                    }}
                  />
                  <input
                    className="rk-input"
                    style={{ paddingLeft: 36 }}
                    placeholder="Filter by product name, type, tag, or collection..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>

                <div className="rk-prod-grid">
                  {scoredProducts.map(({ product, match }) => {
                    const selectedVariantId = selectedMap[product.shopifyProductId];
                    const isSelected = Boolean(selectedVariantId);
                    const atLimit =
                      !isSelected &&
                      data.limits.maxProducts !== null &&
                      selectedCount >= data.limits.maxProducts;

                    return (
                      <div
                        key={product.shopifyProductId}
                        className={`rk-prod-card ${isSelected ? "is-selected" : ""}`}
                      >
                        <div className="rk-prod-thumb">
                          {product.imageUrl ? (
                            <img src={product.imageUrl} alt={product.title} />
                          ) : (
                            <ShoppingBag size={28} color="#96a899" />
                          )}
                          {match.matched && (
                            <span className="rk-prod-match">Suggested</span>
                          )}
                        </div>
                        <div className="rk-prod-body">
                          <label
                            style={{
                              display: "flex",
                              alignItems: "flex-start",
                              gap: 8,
                              cursor: atLimit ? "not-allowed" : "pointer",
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              disabled={atLimit}
                              onChange={() => toggleProduct(product)}
                              style={{ marginTop: 3, accentColor: "#1B3B2B" }}
                            />
                            <div style={{ minWidth: 0 }}>
                              <strong style={{ fontSize: 13.5, color: "var(--rk-forest)", display: "block" }}>
                                {product.title}
                              </strong>
                              <span style={{ fontSize: 12, color: "var(--rk-ink-muted)" }}>
                                {formatMoney(product.priceCents)} ·{" "}
                                {product.available ? "In stock" : "Out of stock"}
                              </span>
                            </div>
                          </label>

                          {product.variants.length > 1 && isSelected && (
                            <select
                              className="rk-select"
                              style={{ fontSize: 12, padding: "6px 8px" }}
                              value={selectedVariantId}
                              onChange={(e) =>
                                setProductVariant(product.shopifyProductId, e.target.value)
                              }
                            >
                              {product.variants.map((v) => (
                                <option key={v.id} value={v.id}>
                                  {v.title} — {formatMoney(v.priceCents)}
                                </option>
                              ))}
                            </select>
                          )}

                          <small style={{ fontSize: 11.5, color: "var(--rk-ink-muted)", marginTop: "auto" }}>
                            {match.reason}
                          </small>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            <div className="rk-wizard-footer">
              <button type="button" className="rk-btn rk-btn-secondary" onClick={() => setStep(2)}>
                <ArrowLeft size={14} /> Back
              </button>
              <button
                type="button"
                className="rk-btn rk-btn-primary"
                disabled={selectedCount === 0}
                onClick={() => setStep(4)}
              >
                Next: Preview &amp; Publish <ArrowRight size={15} />
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 4: Auto-Generated Routine, Brand Color, Live Preview & Publish */}
        {step === 4 && (
          <motion.div
            key="step-4"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <div className="rk-grid-asymmetric" style={{ alignItems: "start" }}>
              {/* Left: Auto-Generated Summary + Brand Color */}
              <div className="rk-card">
                <h2 className="rk-card-title" style={{ fontSize: 18, marginBottom: 6 }}>
                  Step 4 — Review &amp; Publish
                </h2>
                <p style={{ margin: "0 0 18px", fontSize: 13, color: "var(--rk-ink-muted)" }}>
                  RoutineKit automatically generated your routine steps, storefront quiz,
                  and product recommendation rules.
                </p>

                <div style={{ display: "grid", gap: 10, marginBottom: 18 }}>
                  <div style={{ padding: 12, borderRadius: 12, background: "#f6f9f6", border: "1px solid var(--rk-border)" }}>
                    <small style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--rk-sage)" }}>
                      Auto-Generated Structure
                    </small>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "var(--rk-forest)", marginTop: 2 }}>
                      {routineTitle}
                    </div>
                    <div style={{ fontSize: 12.5, color: "var(--rk-ink-muted)" }}>
                      {preset.label} · {selectedList.length} products · {budgetTier} budget · {preset.questions.length} quiz questions
                    </div>
                  </div>

                  <div style={{ padding: 12, borderRadius: 12, background: "#f6f9f6", border: "1px solid var(--rk-border)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                      <small style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--rk-sage)" }}>
                        Brand Color
                      </small>
                      {!data.limits.allowBrandCustomization && (
                        <Link to="/app/plans" style={{ fontSize: 11.5, color: "var(--rk-forest)", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <Lock size={11} /> Unlock on Basic
                        </Link>
                      )}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <input
                        type="color"
                        value={effectivePreviewColor}
                        disabled={!data.limits.allowBrandCustomization}
                        onChange={(e) => setBrandColor(e.target.value)}
                        style={{
                          width: 42,
                          height: 36,
                          padding: 2,
                          borderRadius: 8,
                          border: "1px solid var(--rk-border-strong)",
                          cursor: data.limits.allowBrandCustomization ? "pointer" : "not-allowed",
                        }}
                      />
                      <span style={{ fontSize: 13, fontFamily: "monospace", color: "var(--rk-ink)" }}>
                        {effectivePreviewColor.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <button
                    type="button"
                    className="rk-btn rk-btn-primary"
                    disabled={fetcher.state === "submitting" || isLimitReached || isTemplateLocked}
                    onClick={() => submitRoutine("published")}
                  >
                    <Rocket size={15} />
                    {fetcher.state === "submitting" ? "Publishing..." : "Publish Routine"}
                  </button>
                  <button
                    type="button"
                    className="rk-btn rk-btn-secondary"
                    disabled={fetcher.state === "submitting" || isLimitReached || isTemplateLocked}
                    onClick={() => submitRoutine("draft")}
                  >
                    Save as Draft
                  </button>
                  <button type="button" className="rk-btn rk-btn-ghost rk-btn-sm" onClick={() => setStep(3)}>
                    <ArrowLeft size={14} /> Edit Selected Products
                  </button>
                </div>
              </div>

              {/* Right: Live Storefront Preview */}
              <div
                style={{
                  borderRadius: 22,
                  padding: 24,
                  background: template.appearance.backgroundColor,
                  border: `1.5px solid ${template.appearance.accentColor}`,
                  color: template.appearance.textColor,
                  boxShadow: "var(--rk-shadow-md)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
                  <span
                    className="rk-badge"
                    style={{ background: template.appearance.accentColor, color: effectivePreviewColor }}
                  >
                    <Sparkles size={12} /> Live Preview · {preset.templateName}
                  </span>
                  <div style={{ display: "inline-flex", gap: 4, background: "#fff", padding: 3, borderRadius: 999, border: "1px solid rgba(0,0,0,0.08)" }}>
                    <button
                      type="button"
                      onClick={() => setPreviewTime("am")}
                      style={{
                        border: "none",
                        borderRadius: 999,
                        padding: "5px 11px",
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: "pointer",
                        background: previewTime === "am" ? effectivePreviewColor : "transparent",
                        color: previewTime === "am" ? "#fff" : template.appearance.textColor,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <Sun size={12} /> AM
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewTime("pm")}
                      style={{
                        border: "none",
                        borderRadius: 999,
                        padding: "5px 11px",
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: "pointer",
                        background: previewTime === "pm" ? effectivePreviewColor : "transparent",
                        color: previewTime === "pm" ? "#fff" : template.appearance.textColor,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <Moon size={12} /> PM
                    </button>
                  </div>
                </div>

                <h3 style={{ margin: "0 0 14px", fontFamily: template.appearance.headingFontFamily, fontSize: 22 }}>
                  {routineTitle}
                </h3>

                <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 18 }}>
                  {selectedList.map((item, idx) => (
                    <div
                      key={item.product.shopifyProductId}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        padding: 12,
                        borderRadius: 14,
                        background: template.appearance.surfaceColor,
                        border: `1px solid ${template.appearance.accentColor}`,
                      }}
                    >
                      {item.product.imageUrl ? (
                        <img
                          src={item.product.imageUrl}
                          alt={item.product.title}
                          style={{ width: 46, height: 46, borderRadius: 10, objectFit: "cover" }}
                        />
                      ) : (
                        <span
                          style={{
                            width: 46,
                            height: 46,
                            borderRadius: 10,
                            background: template.appearance.accentColor,
                            color: effectivePreviewColor,
                            display: "grid",
                            placeItems: "center",
                            fontWeight: 700,
                          }}
                        >
                          0{idx + 1}
                        </span>
                      )}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: template.appearance.secondaryColor }}>
                          Step {idx + 1} · {previewTime.toUpperCase()}
                        </div>
                        <strong style={{ fontSize: 13.5, display: "block" }}>
                          {item.product.title}
                        </strong>
                      </div>
                      <strong style={{ fontSize: 13.5 }}>
                        {formatMoney(item.variant.priceCents)}
                      </strong>
                    </div>
                  ))}
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 14, borderTop: `1px solid ${template.appearance.accentColor}` }}>
                  <div>
                    <span style={{ fontSize: 11.5, color: template.appearance.mutedTextColor, display: "block" }}>
                      Complete Bundle
                    </span>
                    <strong style={{ fontSize: 20 }}>{formatMoney(totalPriceCents)}</strong>
                  </div>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 7,
                      padding: "10px 18px",
                      borderRadius: 999,
                      background: effectivePreviewColor,
                      color: "#fff",
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    <ShoppingBag size={14} /> Add Complete Routine
                  </span>
                </div>

                {!data.limits.removeBranding && (
                  <div style={{ textAlign: "center", marginTop: 14, fontSize: 11, color: template.appearance.mutedTextColor }}>
                    Powered by RoutineKit
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export const headers = (headersArgs: Parameters<typeof boundary.headers>[0]) =>
  boundary.headers(headersArgs);
