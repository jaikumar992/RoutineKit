import { CATEGORY_LABELS } from "../data/demo-data";
import type {
  BudgetTier,
  ProductMappingDTO,
  RecommendationInput,
  RecommendationResult,
  RecommendedStep,
  RoutineCategory,
} from "../types/routine";

const SLOT_ORDER: Record<RoutineCategory, Array<{ slotType: string; label: string }>> = {
  skincare: [
    { slotType: "cleanser", label: "Cleanse" },
    { slotType: "serum", label: "Treat" },
    { slotType: "moisturizer", label: "Moisturize" },
    { slotType: "spf", label: "Protect" },
    { slotType: "mask", label: "Weekly Mask" },
  ],
  haircare: [
    { slotType: "cleanser", label: "Cleanse" },
    { slotType: "mask", label: "Repair Mask" },
    { slotType: "styling", label: "Leave-In" },
    { slotType: "treatment", label: "Scalp Serum" },
  ],
  makeup: [
    { slotType: "primer", label: "Prep" },
    { slotType: "complexion", label: "Complexion" },
    { slotType: "color", label: "Lip & Cheek" },
    { slotType: "treatment", label: "Set & Glow" },
  ],
  fitness: [
    { slotType: "hydration", label: "Pre-Workout" },
    { slotType: "supplement", label: "Post-Workout" },
    { slotType: "recovery", label: "Night Recovery" },
  ],
  grooming: [
    { slotType: "cleanser", label: "Wash" },
    { slotType: "treatment", label: "Shave & Beard" },
    { slotType: "spf", label: "Hydrate + SPF" },
  ],
  essentials: [
    { slotType: "cleanser", label: "Body Cleanse" },
    { slotType: "treatment", label: "Daily Care" },
    { slotType: "recovery", label: "Evening Wind-Down" },
  ],
};

const BUDGET_TIER_RANK: Record<Exclude<BudgetTier, "any">, number> = {
  essential: 1,
  mid: 2,
  luxury: 3,
};

const BUDGET_MAX_CENTS: Record<BudgetTier, number> = {
  essential: 11000,
  mid: 20000,
  luxury: 50000,
  any: 999999,
};

function scoreProduct(
  product: ProductMappingDTO,
  input: RecommendationInput,
  timeOfDay: "am" | "pm",
): { score: number; reason: string } {
  let score = product.priority * 0.45;
  const reasons: string[] = [];

  // Category match is mandatory before calling this, but reinforce
  if (product.category === input.category) {
    score += 20;
  }

  // Time of day compatibility
  if (product.timeOfDay === timeOfDay || product.timeOfDay === "both") {
    score += 18;
  } else {
    score -= 22;
  }

  // Goal matches
  const matchedGoals = input.goals.filter((g) => product.goals.includes(g));
  if (matchedGoals.length > 0) {
    score += Math.min(matchedGoals.length * 14, 34);
    reasons.push(`Targets ${matchedGoals.slice(0, 2).join(" & ")}`);
  }

  // Profile type match (dry, oily, sensitive, etc.)
  if (input.profileType && product.skinOrHairTypes.includes(input.profileType)) {
    score += 16;
    reasons.push(`Formulated for ${input.profileType} profiles`);
  }

  // Budget alignment
  if (input.budgetTier !== "any") {
    const targetRank = BUDGET_TIER_RANK[input.budgetTier];
    const productRank = BUDGET_TIER_RANK[product.budgetTier];
    const diff = Math.abs(targetRank - productRank);
    if (diff === 0) {
      score += 14;
    } else if (productRank < targetRank) {
      score += 6;
    } else {
      score -= 10 * diff;
    }
  }

  // Exclusion tags
  if (input.profileType && product.excludeIfTags.includes(input.profileType)) {
    score -= 80;
  }
  if (input.excludeTags?.some((t) => product.tags.includes(t))) {
    score -= 80;
  }

  if (reasons.length === 0) {
    reasons.push(product.ruleNotes || "Core step recommended for this category");
  }

  return {
    score: Math.max(0, Math.min(99, Math.round(score))),
    reason: reasons.join(" · "),
  };
}

export function buildRecommendation(
  products: ProductMappingDTO[],
  input: RecommendationInput,
  options?: {
    autoExcludeOutOfStock?: boolean;
    budgetFlexibilityPct?: number;
    maxStepsPerRoutine?: number;
    isDemoData?: boolean;
  },
): RecommendationResult {
  const excludeOutOfStock = options?.autoExcludeOutOfStock ?? true;
  const maxSteps = input.maxSteps ?? options?.maxStepsPerRoutine ?? 6;
  const flexMultiplier = 1 + (options?.budgetFlexibilityPct ?? 15) / 100;
  const budgetCeiling = BUDGET_MAX_CENTS[input.budgetTier] * flexMultiplier;

  const eligible = products.filter((p) => {
    if (excludeOutOfStock && !p.available) return false;
    if (p.category !== input.category) return false;
    if (input.profileType && p.excludeIfTags.includes(input.profileType)) return false;
    return true;
  });

  // Fallback to all available products if a category has no items mapped yet
  const pool =
    eligible.length > 0
      ? eligible
      : products.filter((p) => (!excludeOutOfStock ? true : p.available));

  const slots = SLOT_ORDER[input.category] ?? SLOT_ORDER.skincare;

  const buildForTime = (timeOfDay: "am" | "pm"): RecommendedStep[] => {
    const steps: RecommendedStep[] = [];
    for (const slot of slots) {
      if (steps.length >= maxSteps) break;

      const slotCandidates = pool
        .filter((p) => p.slotType === slot.slotType)
        .filter((p) => p.timeOfDay === timeOfDay || p.timeOfDay === "both");

      if (slotCandidates.length === 0) continue;

      const ranked = slotCandidates
        .map((product) => ({
          product,
          ...scoreProduct(product, input, timeOfDay),
        }))
        .sort((a, b) => b.score - a.score);

      const best = ranked[0];
      if (!best) continue;

      const alternatives = ranked
        .slice(1, 4)
        .map((r) => r.product)
        .concat(
          pool.filter(
            (p) =>
              p.id !== best.product.id &&
              p.category === input.category &&
              !ranked.slice(1, 4).some((r) => r.product.id === p.id),
          ),
        )
        .slice(0, 3);

      steps.push({
        slotType: slot.slotType,
        slotLabel: slot.label,
        timeOfDay,
        reason: best.reason,
        matchScore: best.score,
        product: best.product,
        alternatives,
      });
    }

    // Ensure at least 2 steps per routine if catalog is sparse
    if (steps.length === 0 && pool.length > 0) {
      pool.slice(0, 2).forEach((p, idx) => {
        const { score, reason } = scoreProduct(p, input, timeOfDay);
        steps.push({
          slotType: p.slotType || `step-${idx + 1}`,
          slotLabel: idx === 0 ? "Core Step" : "Support Step",
          timeOfDay,
          reason,
          matchScore: score,
          product: p,
          alternatives: pool.filter((alt) => alt.id !== p.id).slice(0, 2),
        });
      });
    }

    return steps;
  };

  let amSteps = buildForTime("am");
  let pmSteps = buildForTime("pm");

  // Compute unique product basket price (AM + PM sharing the same product only count once)
  const computeBasketPrice = (am: RecommendedStep[], pm: RecommendedStep[]) => {
    const seen = new Set<string>();
    let total = 0;
    for (const s of [...am, ...pm]) {
      if (!seen.has(s.product.shopifyVariantId)) {
        seen.add(s.product.shopifyVariantId);
        total += s.product.priceCents;
      }
    }
    return total;
  };

  let totalPriceCents = computeBasketPrice(amSteps, pmSteps);

  // Trim optional highest-priced PM extras if over budget ceiling
  if (input.budgetTier !== "any" && totalPriceCents > budgetCeiling && pmSteps.length > 2) {
    pmSteps = pmSteps.slice(0, Math.max(2, pmSteps.length - 1));
    totalPriceCents = computeBasketPrice(amSteps, pmSteps);
  }

  const allScores = [...amSteps, ...pmSteps].map((s) => s.matchScore);
  const matchConfidence =
    allScores.length > 0
      ? Math.round(allScores.reduce((sum, s) => sum + s, 0) / allScores.length)
      : 84;

  const categoryLabel = CATEGORY_LABELS[input.category] ?? "Personal Care";
  const topGoal = input.goals[0]
    ? input.goals[0].charAt(0).toUpperCase() + input.goals[0].slice(1)
    : "Daily Balance";

  return {
    routineTitle: `${topGoal} ${categoryLabel} Ritual`,
    category: input.category,
    budgetTier: input.budgetTier,
    matchConfidence,
    amSteps,
    pmSteps,
    totalPriceCents,
    currency: pool[0]?.currency ?? "USD",
    summary: `Curated ${amSteps.length} morning and ${pmSteps.length} evening steps matched to ${input.goals.length > 0 ? input.goals.join(", ") : "daily balance"} within your ${input.budgetTier === "any" ? "preferred" : input.budgetTier} budget.`,
    isDemoData: options?.isDemoData ?? false,
  };
}
