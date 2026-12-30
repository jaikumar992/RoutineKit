export type RoutineCategory =
  | "skincare"
  | "makeup"
  | "fitness"
  | "haircare"
  | "grooming"
  | "essentials";

export type BudgetTier = "essential" | "mid" | "luxury" | "any";
export type TimeOfDay = "am" | "pm" | "both";
export type RoutineStatus = "draft" | "published" | "archived";

export interface AppearanceConfig {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  mutedTextColor: string;
  fontFamily: string;
  headingFontFamily: string;
  buttonStyle: "pill" | "rounded" | "sharp";
  layoutStyle: "editorial" | "split" | "card-grid" | "minimal";
  animationPreset: "gentle" | "crisp" | "luxe" | "none";
  borderRadius: number;
  showBadges: boolean;
  showRoutineTimeline: boolean;
}

export interface RoutineTemplate {
  id: string;
  name: string;
  category: RoutineCategory;
  categoryLabel: string;
  tagline: string;
  description: string;
  bestFor: string[];
  previewSteps: string[];
  appearance: AppearanceConfig;
  swatchColors: string[];
}

export interface RoutineStepDTO {
  id: string;
  position: number;
  stepName: string;
  slotLabel: string;
  instructions: string;
  timeOfDay: TimeOfDay;
  isOptional: boolean;
  shopifyProductId: string | null;
  shopifyVariantId: string | null;
  productTitle: string | null;
  productHandle: string | null;
  productImageUrl: string | null;
  productPriceCents: number;
  currency: string;
  alternativeIds: string[];
}

export interface RoutineDTO {
  id: string;
  shop: string;
  title: string;
  slug: string;
  description: string;
  category: RoutineCategory;
  templateId: string;
  status: RoutineStatus;
  goalTags: string[];
  budgetTier: BudgetTier;
  timeOfDay: TimeOfDay;
  isDefault: boolean;
  completions: number;
  conversions: number;
  revenueCents: number;
  steps: RoutineStepDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface QuizOption {
  id: string;
  label: string;
  value: string;
  description?: string;
  icon?: string;
  tags?: string[];
  budgetMaxCents?: number;
}

export interface QuizQuestionDTO {
  id: string;
  shop: string;
  position: number;
  questionKey: string;
  prompt: string;
  description: string;
  type: "single" | "multi" | "budget" | "category";
  required: boolean;
  enabled: boolean;
  weight: number;
  options: QuizOption[];
}

export interface ProductMappingDTO {
  id: string;
  shop: string;
  shopifyProductId: string;
  shopifyVariantId: string;
  title: string;
  handle: string;
  vendor: string;
  imageUrl: string | null;
  priceCents: number;
  compareAtCents: number | null;
  currency: string;
  available: boolean;
  inventoryQuantity: number | null;
  category: RoutineCategory;
  slotType: string;
  timeOfDay: TimeOfDay;
  goals: string[];
  skinOrHairTypes: string[];
  budgetTier: Exclude<BudgetTier, "any">;
  tags: string[];
  priority: number;
  ruleNotes: string;
  excludeIfTags: string[];
}

export interface ShopConfigDTO {
  shop: string;
  storeName: string;
  currency: string;
  activeTemplateId: string;
  buttonText: string;
  widgetPlacement: string;
  allowProductSwap: boolean;
  allowSaveShare: boolean;
  showMorningEvening: boolean;
  autoExcludeOutOfStock: boolean;
  budgetFlexibilityPct: number;
  maxStepsPerRoutine: number;
  appearance: AppearanceConfig;
  quizIntroTitle: string;
  quizIntroSubtitle: string;
  contactEmail: string;
  isDemoMode: boolean;
}

export interface SavedRoutineDTO {
  id: string;
  shop: string;
  shareToken: string;
  customerName: string | null;
  customerEmail: string | null;
  routineTitle: string;
  category: RoutineCategory;
  budgetTier: BudgetTier;
  answers: Record<string, string | string[]>;
  amSteps: RecommendedStep[];
  pmSteps: RecommendedStep[];
  totalPriceCents: number;
  currency: string;
  addedToCart: boolean;
  createdAt: string;
}

export interface RecommendedStep {
  slotType: string;
  slotLabel: string;
  timeOfDay: "am" | "pm";
  reason: string;
  matchScore: number;
  product: ProductMappingDTO;
  alternatives: ProductMappingDTO[];
}

export interface RecommendationInput {
  category: RoutineCategory;
  goals: string[];
  budgetTier: BudgetTier;
  profileType?: string;
  sensitivity?: string;
  maxSteps?: number;
  excludeTags?: string[];
}

export interface RecommendationResult {
  routineTitle: string;
  category: RoutineCategory;
  budgetTier: BudgetTier;
  matchConfidence: number;
  amSteps: RecommendedStep[];
  pmSteps: RecommendedStep[];
  totalPriceCents: number;
  currency: string;
  summary: string;
  isDemoData: boolean;
}

export interface AnalyticsOverviewDTO {
  isDemoMode: boolean;
  kpis: {
    quizStarts: number;
    quizCompletions: number;
    completionRate: number;
    savedRoutines: number;
    addToCartRate: number;
    attributedRevenueCents: number;
    avgRoutineValueCents: number;
    activePublishedRoutines: number;
  };
  timeseries: Array<{
    date: string;
    quizzes: number;
    completions: number;
    cartAdds: number;
    revenue: number;
  }>;
  categoryBreakdown: Array<{
    name: string;
    category: RoutineCategory;
    routines: number;
    conversions: number;
    revenue: number;
  }>;
  topProducts: Array<{
    title: string;
    category: string;
    selections: number;
    revenue: number;
  }>;
}
