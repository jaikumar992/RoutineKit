import type { BudgetTier, RoutineCategory } from "../types/routine";

export interface PresetQuestionOption {
  value: string;
  label: string;
}

export interface PresetCategoryQuestion {
  key: string;
  label: string;
  helper: string;
  options: PresetQuestionOption[];
}

export interface CategoryPreset {
  category: RoutineCategory;
  label: string;
  templateId: string;
  templateName: string;
  image: string;
  tagline: string;
  defaultTitle: string;
  matchKeywords: string[];
  questions: PresetCategoryQuestion[];
  slotBlueprint: Array<{
    slotType: string;
    stepName: string;
    slotLabel: string;
    timeOfDay: "am" | "pm" | "both";
    instructions: string;
  }>;
}

export const CATEGORY_PRESETS: CategoryPreset[] = [
  {
    category: "skincare",
    label: "Skincare",
    templateId: "botanical-glow",
    templateName: "Botanical Glow",
    image: "/images/templates/botanical-glow.jpg",
    tagline: "Glow, hydration, barrier care & daily SPF.",
    defaultTitle: "Personalized Skincare Ritual",
    matchKeywords: ["skin", "cleanser", "serum", "moisturizer", "cream", "spf", "sunscreen", "toner", "mask", "retinol", "vitamin c", "hydrat"],
    questions: [
      {
        key: "primaryGoal",
        label: "Primary skin goal",
        helper: "Guides which products are prioritized first.",
        options: [
          { value: "hydration", label: "Deep Hydration & Plumpness" },
          { value: "glow", label: "Radiance & Even Tone" },
          { value: "calm", label: "Calm Sensitivity & Barrier Repair" },
          { value: "clarity", label: "Clear Pores & Oil Balance" },
          { value: "repair", label: "Smooth Texture & Renewal" },
        ],
      },
      {
        key: "profileType",
        label: "Typical skin type",
        helper: "Filters textures and finishes automatically.",
        options: [
          { value: "balanced", label: "Balanced / Normal" },
          { value: "dry", label: "Dry / Dehydrated" },
          { value: "combination", label: "Combination" },
          { value: "oily", label: "Oily / Blemish-Prone" },
          { value: "sensitive", label: "Sensitive / Reactive" },
        ],
      },
      {
        key: "budgetTier",
        label: "Target routine budget",
        helper: "Matches the ideal price range for shoppers.",
        options: [
          { value: "essential", label: "Essential (Value-friendly)" },
          { value: "mid", label: "Curated (Balanced mid-range)" },
          { value: "luxury", label: "Prestige (Premium tier)" },
          { value: "any", label: "Any budget" },
        ],
      },
    ],
    slotBlueprint: [
      { slotType: "cleanser", stepName: "Gentle Cleanse", slotLabel: "Cleanse", timeOfDay: "both", instructions: "Massage gently onto damp skin and rinse with lukewarm water." },
      { slotType: "serum", stepName: "Targeted Serum", slotLabel: "Treat", timeOfDay: "am", instructions: "Press a few drops onto clean skin before moisturizing." },
      { slotType: "moisturizer", stepName: "Barrier Moisturizer", slotLabel: "Moisturize", timeOfDay: "both", instructions: "Smooth evenly over face and neck to lock in hydration." },
      { slotType: "spf", stepName: "Daily UV Shield", slotLabel: "Protect", timeOfDay: "am", instructions: "Apply generously as the final step of the morning routine." },
    ],
  },
  {
    category: "makeup",
    label: "Makeup",
    templateId: "beauty-blush",
    templateName: "Beauty Blush",
    image: "/images/templates/beauty-blush.jpg",
    tagline: "Primer, skin tint, cheek & velvet lip edits.",
    defaultTitle: "Everyday Makeup Edit",
    matchKeywords: ["makeup", "primer", "tint", "foundation", "blush", "lip", "cheek", "mascara", "concealer", "gloss", "glow", "beauty"],
    questions: [
      {
        key: "primaryGoal",
        label: "Preferred makeup finish",
        helper: "Select the look your shoppers love most.",
        options: [
          { value: "glow", label: "Dewy & Radiant" },
          { value: "minimal", label: "Natural 'No-Makeup' Look" },
          { value: "hydration", label: "Skin-First Hydrating Tint" },
          { value: "clarity", label: "Soft-Matte Longwear" },
        ],
      },
      {
        key: "profileType",
        label: "Skin undertone / type",
        helper: "Improves formula pairing automatically.",
        options: [
          { value: "balanced", label: "Balanced / All Skin Types" },
          { value: "dry", label: "Dry / Needs Dewy Prep" },
          { value: "combination", label: "Combination" },
          { value: "oily", label: "Oily / Shine-Control" },
        ],
      },
      {
        key: "budgetTier",
        label: "Target bundle budget",
        helper: "Matches the ideal price range for shoppers.",
        options: [
          { value: "essential", label: "Essential" },
          { value: "mid", label: "Curated" },
          { value: "luxury", label: "Prestige" },
          { value: "any", label: "Any budget" },
        ],
      },
    ],
    slotBlueprint: [
      { slotType: "primer", stepName: "Silk Prep Primer", slotLabel: "Prep", timeOfDay: "am", instructions: "Smooth a thin layer over moisturized skin to prep." },
      { slotType: "complexion", stepName: "Base Complexion", slotLabel: "Complexion", timeOfDay: "am", instructions: "Blend evenly from the center of the face outward." },
      { slotType: "color", stepName: "Cheek & Lip Color", slotLabel: "Color", timeOfDay: "both", instructions: "Tap gently onto apples of cheeks and lips." },
      { slotType: "treatment", stepName: "Finishing Touch", slotLabel: "Set & Glow", timeOfDay: "am", instructions: "Lightly finish to keep your look fresh all day." },
    ],
  },
  {
    category: "fitness",
    label: "Fitness / Gym",
    templateId: "power-fit",
    templateName: "PowerFit",
    image: "/images/templates/power-fit.jpg",
    tagline: "Pre-workout, protein & night recovery stacks.",
    defaultTitle: "Daily Training & Recovery Stack",
    matchKeywords: ["fitness", "gym", "workout", "protein", "whey", "electrolyte", "hydration", "creatine", "magnesium", "recovery", "energy", "supplement", "pre-workout"],
    questions: [
      {
        key: "primaryGoal",
        label: "Primary fitness goal",
        helper: "Shapes supplement and gear recommendations.",
        options: [
          { value: "recovery", label: "Energy & Recovery" },
          { value: "repair", label: "Strength & Muscle Rebuild" },
          { value: "hydration", label: "Hydration & Endurance" },
          { value: "minimal", label: "Daily Wellness Foundation" },
        ],
      },
      {
        key: "profileType",
        label: "Training schedule",
        helper: "Aligns AM vs PM routine timing.",
        options: [
          { value: "balanced", label: "3–4 Workouts / Week" },
          { value: "oily", label: "High-Intensity Daily Training" },
          { value: "dry", label: "Light / Mobility Focused" },
          { value: "sensitive", label: "Evening Training / Recovery" },
        ],
      },
      {
        key: "budgetTier",
        label: "Target stack budget",
        helper: "Matches the ideal price range for shoppers.",
        options: [
          { value: "essential", label: "Essential" },
          { value: "mid", label: "Curated" },
          { value: "luxury", label: "Prestige" },
          { value: "any", label: "Any budget" },
        ],
      },
    ],
    slotBlueprint: [
      { slotType: "hydration", stepName: "Pre-Workout Hydration", slotLabel: "Pre-Workout", timeOfDay: "am", instructions: "Mix with cold water 20 minutes before training." },
      { slotType: "supplement", stepName: "Post-Workout Rebuild", slotLabel: "Post-Workout", timeOfDay: "am", instructions: "Take within 45 minutes after finishing your session." },
      { slotType: "recovery", stepName: "Evening Recovery", slotLabel: "Night Recovery", timeOfDay: "pm", instructions: "Support restful recovery before sleep." },
    ],
  },
  {
    category: "haircare",
    label: "Haircare",
    templateId: "pure-hair",
    templateName: "Pure Hair",
    image: "/images/templates/pure-hair.jpg",
    tagline: "Scalp balance, bond repair & styling elixirs.",
    defaultTitle: "Signature Hair & Scalp Routine",
    matchKeywords: ["hair", "shampoo", "conditioner", "scalp", "curl", "mask", "oil", "elixir", "leave-in", "bond", "serum", "frizz"],
    questions: [
      {
        key: "primaryGoal",
        label: "Top hair goal",
        helper: "Selects wash-day and treatment priorities.",
        options: [
          { value: "repair", label: "Bond Repair & Strength" },
          { value: "hydration", label: "Deep Moisture & Softness" },
          { value: "clarity", label: "Scalp Balance & Volume" },
          { value: "glow", label: "Smooth Shine & Frizz Control" },
        ],
      },
      {
        key: "profileType",
        label: "Hair texture / scalp type",
        helper: "Avoids overly heavy or drying formulas.",
        options: [
          { value: "balanced", label: "Balanced / Straight to Wavy" },
          { value: "dry", label: "Dry / Curly or Coily" },
          { value: "oily", label: "Oily Scalp / Fine Strands" },
          { value: "sensitive", label: "Sensitive Scalp" },
        ],
      },
      {
        key: "budgetTier",
        label: "Target routine budget",
        helper: "Matches the ideal price range for shoppers.",
        options: [
          { value: "essential", label: "Essential" },
          { value: "mid", label: "Curated" },
          { value: "luxury", label: "Prestige" },
          { value: "any", label: "Any budget" },
        ],
      },
    ],
    slotBlueprint: [
      { slotType: "cleanser", stepName: "Scalp Balance Cleanse", slotLabel: "Cleanse", timeOfDay: "am", instructions: "Massage into wet scalp and rinse thoroughly." },
      { slotType: "mask", stepName: "Repair Hair Mask", slotLabel: "Repair Mask", timeOfDay: "pm", instructions: "Apply mid-lengths to ends and leave for 5–10 minutes." },
      { slotType: "styling", stepName: "Leave-In Shield", slotLabel: "Leave-In", timeOfDay: "am", instructions: "Work a small amount through damp hair before styling." },
    ],
  },
  {
    category: "grooming",
    label: "Men's Grooming",
    templateId: "gentleman",
    templateName: "Gentleman",
    image: "/images/templates/gentleman.jpg",
    tagline: "Daily wash, shave balm, beard oil & matte SPF.",
    defaultTitle: "Modern Grooming Essentials",
    matchKeywords: ["groom", "beard", "shave", "razor", "aftershave", "charcoal", "face wash", "men", "balm", "matte", "spf", "elixir"],
    questions: [
      {
        key: "primaryGoal",
        label: "Primary grooming focus",
        helper: "Prioritizes key daily items automatically.",
        options: [
          { value: "minimal", label: "Simple Daily 3-Step" },
          { value: "clarity", label: "Clear Skin & Oil Control" },
          { value: "calm", label: "Smooth Shave & Soothing Care" },
          { value: "hydration", label: "Soft Beard & Skin Hydration" },
        ],
      },
      {
        key: "profileType",
        label: "Skin / beard profile",
        helper: "Pairs lightweight or nourishing finishes.",
        options: [
          { value: "balanced", label: "Balanced / Short Beard" },
          { value: "oily", label: "Oily / Active Skin" },
          { value: "dry", label: "Dry Skin / Full Beard" },
          { value: "sensitive", label: "Sensitive / Razor-Bump Prone" },
        ],
      },
      {
        key: "budgetTier",
        label: "Target kit budget",
        helper: "Matches the ideal price range for shoppers.",
        options: [
          { value: "essential", label: "Essential" },
          { value: "mid", label: "Curated" },
          { value: "luxury", label: "Prestige" },
          { value: "any", label: "Any budget" },
        ],
      },
    ],
    slotBlueprint: [
      { slotType: "cleanser", stepName: "Charcoal Face Wash", slotLabel: "Wash", timeOfDay: "both", instructions: "Lather over face and neck morning and night." },
      { slotType: "treatment", stepName: "Shave & Beard Care", slotLabel: "Shave & Beard", timeOfDay: "pm", instructions: "Work a few drops through facial hair or after shaving." },
      { slotType: "spf", stepName: "Matte Defense SPF", slotLabel: "Hydrate + SPF", timeOfDay: "am", instructions: "Apply daily for shine-free moisture and sun protection." },
    ],
  },
  {
    category: "essentials",
    label: "Daily Essentials",
    templateId: "daily-essentials",
    templateName: "Daily Essentials",
    image: "/images/templates/daily-essentials.jpg",
    tagline: "Body wash, deodorant balm & everyday wellness.",
    defaultTitle: "Everyday Care Bundle",
    matchKeywords: ["body", "wash", "soap", "deodorant", "balm", "hand", "mist", "candle", "essential", "lotion", "refill", "sleep"],
    questions: [
      {
        key: "primaryGoal",
        label: "Everyday focus",
        helper: "Highlights your best repeat staples.",
        options: [
          { value: "minimal", label: "Effortless Daily Staples" },
          { value: "calm", label: "Relaxing Evening Wind-Down" },
          { value: "hydration", label: "Nourishing Body Hydration" },
          { value: "clarity", label: "Fresh Morning Reset" },
        ],
      },
      {
        key: "profileType",
        label: "Sensitivity preference",
        helper: "Matches clean everyday formulas.",
        options: [
          { value: "balanced", label: "All Skin Types" },
          { value: "sensitive", label: "Sensitive / Gentle Only" },
          { value: "dry", label: "Extra Dry Skin" },
        ],
      },
      {
        key: "budgetTier",
        label: "Target bundle budget",
        helper: "Matches the ideal price range for shoppers.",
        options: [
          { value: "essential", label: "Essential" },
          { value: "mid", label: "Curated" },
          { value: "luxury", label: "Prestige" },
          { value: "any", label: "Any budget" },
        ],
      },
    ],
    slotBlueprint: [
      { slotType: "cleanser", stepName: "Botanical Body Cleanse", slotLabel: "Cleanse", timeOfDay: "both", instructions: "Lather generously in the shower and rinse clean." },
      { slotType: "treatment", stepName: "Daily Freshness Care", slotLabel: "Daily Care", timeOfDay: "am", instructions: "Apply to clean, dry skin every morning." },
      { slotType: "recovery", stepName: "Evening Comfort Mist", slotLabel: "Wind-Down", timeOfDay: "pm", instructions: "Mist lightly in the evening for a calming routine." },
    ],
  },
];

export function getCategoryPreset(category: string): CategoryPreset {
  return (
    CATEGORY_PRESETS.find((p) => p.category === category) ?? CATEGORY_PRESETS[0]
  );
}

export function getCategoryPresetByTemplate(templateId: string): CategoryPreset {
  return (
    CATEGORY_PRESETS.find((p) => p.templateId === templateId) ?? CATEGORY_PRESETS[0]
  );
}

/**
 * Scores a real Shopify product against the merchant's chosen category & answers
 * to surface the best suggested matches automatically in Step 3.
 */
export function scoreSuggestedProduct(
  product: {
    title: string;
    productType: string;
    tags: string[];
    collections?: string[];
    priceCents: number;
    available: boolean;
  },
  category: RoutineCategory,
  answers: { primaryGoal?: string; profileType?: string; budgetTier?: BudgetTier },
): { score: number; matched: boolean; reason: string } {
  const preset = getCategoryPreset(category);
  const haystack = [
    product.title,
    product.productType,
    ...(product.tags || []),
    ...(product.collections || []),
  ]
    .join(" ")
    .toLowerCase();

  let score = 0;
  const reasons: string[] = [];

  for (const kw of preset.matchKeywords) {
    if (haystack.includes(kw)) {
      score += 22;
      if (reasons.length < 1) reasons.push(`Matches "${kw}"`);
    }
  }

  if (answers.primaryGoal && haystack.includes(answers.primaryGoal.toLowerCase())) {
    score += 20;
    reasons.push(`Fits ${answers.primaryGoal} goal`);
  }

  if (answers.profileType && haystack.includes(answers.profileType.toLowerCase())) {
    score += 15;
    reasons.push(`Great for ${answers.profileType}`);
  }

  if (answers.budgetTier === "essential" && product.priceCents <= 3800) score += 8;
  if (answers.budgetTier === "mid" && product.priceCents >= 2500 && product.priceCents <= 6500) score += 8;
  if (answers.budgetTier === "luxury" && product.priceCents >= 5000) score += 8;
  if (product.available) score += 5;

  return {
    score: Math.min(100, score),
    matched: score >= 20,
    reason: reasons.length > 0 ? reasons.join(" · ") : "From your Shopify catalog",
  };
}
