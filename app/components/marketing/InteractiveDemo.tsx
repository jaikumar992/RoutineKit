import { useMemo, useState } from "react";
import {
  ArrowLeftRight,
  Check,
  Moon,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Sun,
} from "lucide-react";
import { CATEGORY_LABELS, DEMO_PRODUCTS, formatMoney } from "../../data/demo-data";
import { ROUTINE_TEMPLATES } from "../../data/templates";
import type { BudgetTier, RoutineCategory } from "../../types/routine";

const DEMO_GOALS = [
  { id: "hydration", label: "Deep Hydration" },
  { id: "glow", label: "Radiance & Glow" },
  { id: "calm", label: "Calm & Barrier" },
  { id: "clarity", label: "Clear & Balance" },
  { id: "repair", label: "Strength & Repair" },
  { id: "recovery", label: "Energy & Recovery" },
  { id: "minimal", label: "Effortless Daily" },
];

const DEMO_BUDGETS: Array<{ id: BudgetTier; label: string; sub: string }> = [
  { id: "essential", label: "Essential", sub: "Under $95" },
  { id: "mid", label: "Curated", sub: "$95 – $180" },
  { id: "luxury", label: "Prestige", sub: "$180+" },
];

export function InteractiveDemo() {
  const [category, setCategory] = useState<RoutineCategory>("skincare");
  const [goals, setGoals] = useState<string[]>(["hydration", "glow"]);
  const [budget, setBudget] = useState<BudgetTier>("mid");
  const [activeTab, setActiveTab] = useState<"am" | "pm">("am");
  const [swaps, setSwaps] = useState<Record<string, number>>({});
  const [cartAdded, setCartAdded] = useState(false);

  const activeTemplate = useMemo(
    () =>
      ROUTINE_TEMPLATES.find((t) => t.category === category) ??
      ROUTINE_TEMPLATES[0],
    [category],
  );

  const toggleGoal = (goalId: string) => {
    setCartAdded(false);
    setGoals((prev) =>
      prev.includes(goalId)
        ? prev.length > 1
          ? prev.filter((g) => g !== goalId)
          : prev
        : prev.length >= 3
          ? [...prev.slice(1), goalId]
          : [...prev, goalId],
    );
  };

  const categoryProducts = useMemo(() => {
    return DEMO_PRODUCTS.filter((p) => p.category === category);
  }, [category]);

  const displayedSteps = useMemo(() => {
    const filtered = categoryProducts.filter(
      (p) => p.timeOfDay === activeTab || p.timeOfDay === "both",
    );
    const base = filtered.length > 0 ? filtered : categoryProducts;
    return base.map((p, idx) => {
      const swapIndex = swaps[`${category}-${activeTab}-${idx}`] ?? 0;
      const allAlts = [p, ...categoryProducts.filter((x) => x.id !== p.id)];
      const chosen = allAlts[swapIndex % allAlts.length];
      const goalOverlap = chosen.goals.filter((g) => goals.includes(g)).length;
      const score = Math.min(99, 82 + goalOverlap * 6 + (chosen.budgetTier === budget ? 5 : 0));
      return { key: `${category}-${activeTab}-${idx}`, slot: p.slotType, chosen, score, altCount: allAlts.length };
    });
  }, [categoryProducts, activeTab, swaps, category, goals, budget]);

  const totalPrice = useMemo(() => {
    const unique = new Map<string, number>();
    for (const s of displayedSteps) {
      unique.set(s.chosen.shopifyVariantId, s.chosen.priceCents);
    }
    return Array.from(unique.values()).reduce((a, b) => a + b, 0);
  }, [displayedSteps]);

  const handleSwap = (key: string) => {
    setCartAdded(false);
    setSwaps((prev) => ({ ...prev, [key]: (prev[key] ?? 0) + 1 }));
  };

  return (
    <div className="rk-demo-shell">
      {/* Left: Interactive Quiz Controls */}
      <div className="rk-demo-controls">
        <div className="rk-demo-badge-row">
          <span className="rk-badge rk-badge-sage">
            <Sparkles size={12} /> Interactive Demo
          </span>
          <span className="rk-badge rk-badge-demo">Sample Catalog</span>
        </div>

        <div className="rk-demo-group">
          <label className="rk-demo-label">1. Choose Routine Category</label>
          <div className="rk-demo-pills">
            {(Object.keys(CATEGORY_LABELS) as RoutineCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setSwaps({});
                  setCartAdded(false);
                }}
                className={`rk-demo-pill ${category === cat ? "is-active" : ""}`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>

        <div className="rk-demo-group">
          <label className="rk-demo-label">2. Select up to 3 Goals</label>
          <div className="rk-demo-pills">
            {DEMO_GOALS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => toggleGoal(g.id)}
                className={`rk-demo-pill is-subtle ${goals.includes(g.id) ? "is-active" : ""}`}
              >
                {goals.includes(g.id) && <Check size={12} />}
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rk-demo-group">
          <label className="rk-demo-label">3. Preferred Budget</label>
          <div className="rk-demo-budget-grid">
            {DEMO_BUDGETS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setBudget(b.id);
                  setCartAdded(false);
                }}
                className={`rk-demo-budget-card ${budget === b.id ? "is-active" : ""}`}
              >
                <strong>{b.label}</strong>
                <span>{b.sub}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="rk-demo-template-note">
          <span>Active Template Preview:</span>
          <strong>{activeTemplate.name}</strong>
          <div className="rk-demo-swatches">
            {activeTemplate.swatchColors.map((c) => (
              <span key={c} style={{ background: c }} />
            ))}
          </div>
        </div>
      </div>

      {/* Right: Live Result Preview */}
      <div
        className="rk-demo-preview"
        style={{
          background: activeTemplate.appearance.backgroundColor,
          color: activeTemplate.appearance.textColor,
          borderColor: activeTemplate.appearance.accentColor,
        }}
      >
        <div className="rk-demo-preview-head">
          <div>
            <span
              className="rk-demo-eyebrow"
              style={{ color: activeTemplate.appearance.secondaryColor }}
            >
              {activeTemplate.categoryLabel} · {activeTemplate.name}
            </span>
            <h3 style={{ fontFamily: activeTemplate.appearance.headingFontFamily }}>
              Your Personalized {activeTab === "am" ? "Morning" : "Evening"} Ritual
            </h3>
          </div>
          <div className="rk-demo-toggle">
            <button
              type="button"
              onClick={() => setActiveTab("am")}
              className={activeTab === "am" ? "is-active" : ""}
              style={
                activeTab === "am"
                  ? { background: activeTemplate.appearance.primaryColor, color: "#fff" }
                  : undefined
              }
            >
              <Sun size={13} /> AM
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("pm")}
              className={activeTab === "pm" ? "is-active" : ""}
              style={
                activeTab === "pm"
                  ? { background: activeTemplate.appearance.primaryColor, color: "#fff" }
                  : undefined
              }
            >
              <Moon size={13} /> PM
            </button>
          </div>
        </div>

        <div className="rk-demo-steps">
          {displayedSteps.map((step, i) => (
            <div
              key={step.key}
              className="rk-demo-step-card"
              style={{
                borderRadius: Math.min(activeTemplate.appearance.borderRadius, 16),
                background: activeTemplate.appearance.surfaceColor,
              }}
            >
              <div
                className="rk-demo-step-num"
                style={{
                  background: activeTemplate.appearance.accentColor,
                  color: activeTemplate.appearance.primaryColor,
                }}
              >
                0{i + 1}
              </div>
              <div className="rk-demo-step-info">
                <div className="rk-demo-step-meta">
                  <span style={{ textTransform: "capitalize" }}>{step.slot}</span>
                  <span
                    className="rk-demo-match"
                    style={{ color: activeTemplate.appearance.primaryColor }}
                  >
                    {step.score}% match
                  </span>
                </div>
                <strong>{step.chosen.title}</strong>
                <small style={{ color: activeTemplate.appearance.mutedTextColor }}>
                  {step.chosen.ruleNotes}
                </small>
              </div>
              <div className="rk-demo-step-right">
                <span className="rk-demo-price">
                  {formatMoney(step.chosen.priceCents)}
                </span>
                {step.altCount > 1 && (
                  <button
                    type="button"
                    onClick={() => handleSwap(step.key)}
                    className="rk-demo-swap-btn"
                    title="Swap product"
                  >
                    <ArrowLeftRight size={12} /> Swap
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="rk-demo-footer">
          <div>
            <span style={{ color: activeTemplate.appearance.mutedTextColor, fontSize: 12 }}>
              Complete {activeTab.toUpperCase()} Bundle
            </span>
            <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.02em" }}>
              {formatMoney(totalPrice)}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              onClick={() => setSwaps({})}
              className="rk-demo-reset"
              title="Reset swaps"
            >
              <RefreshCw size={14} />
            </button>
            <button
              type="button"
              onClick={() => setCartAdded(true)}
              className="rk-demo-cta"
              style={{
                background: activeTemplate.appearance.primaryColor,
                borderRadius:
                  activeTemplate.appearance.buttonStyle === "pill"
                    ? 999
                    : activeTemplate.appearance.buttonStyle === "sharp"
                      ? 4
                      : 10,
              }}
            >
              {cartAdded ? (
                <>
                  <Check size={15} /> Added {displayedSteps.length} items to Cart (Demo)
                </>
              ) : (
                <>
                  <ShoppingBag size={15} /> Add Complete Routine
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
