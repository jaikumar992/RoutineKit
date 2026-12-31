import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Layers,
  LayoutDashboard,
  Palette,
  Pause,
  Play,
  ShoppingBag,
  Sparkles,
  SunMoon,
} from "lucide-react";

interface DemoSlide {
  id: string;
  badge: string;
  title: string;
  caption: string;
  type: "overview" | "builder" | "appearance" | "reel";
}

const SLIDES: DemoSlide[] = [
  {
    id: "overview",
    badge: "App Screen · Analytics",
    title: "Track quiz completions, routine saves, and cart conversion",
    caption:
      "A calm Shopify admin overview built with Polaris and live PostgreSQL analytics — clear trends without clutter.",
    type: "overview",
  },
  {
    id: "builder",
    badge: "App Screen · Routine Builder",
    title: "Compose AM & PM rituals with drag-and-drop steps",
    caption:
      "Assign real Shopify products and variants to every step, reorder seamlessly, preview, and publish in one click.",
    type: "builder",
  },
  {
    id: "appearance",
    badge: "App Screen · Theme Customizer",
    title: "Customize every template with real-time preview",
    caption:
      "Tune forest, blush, sand, or emerald palettes, typography, button styles, and corner radius before going live.",
    type: "appearance",
  },
  {
    id: "reel",
    badge: "Storefront Walkthrough · Video Preview",
    title: "From quiz click to complete routine in the cart",
    caption:
      "Watch how shoppers answer a quick multi-step quiz, swap products, and add their tailored bundle straight to Shopify Checkout.",
    type: "reel",
  },
];

function SlideVisual({ type }: { type: DemoSlide["type"] }) {
  if (type === "overview") {
    return (
      <div className="rk-shot-window">
        <div className="rk-shot-chrome">
          <span className="rk-dot" /><span className="rk-dot" /><span className="rk-dot" />
          <span className="rk-shot-url">admin.shopify.com/apps/routinekit</span>
        </div>
        <div className="rk-shot-body">
          <div className="rk-shot-sidebar">
            <div className="rk-shot-nav is-active"><LayoutDashboard size={13} /> Overview</div>
            <div className="rk-shot-nav"><Layers size={13} /> Routine Builder</div>
            <div className="rk-shot-nav"><Palette size={13} /> Templates</div>
            <div className="rk-shot-nav"><Sparkles size={13} /> Quiz Builder</div>
          </div>
          <div className="rk-shot-main">
            <div className="rk-shot-kpis">
              <div className="rk-shot-kpi"><span>Active Routines</span><strong>AM / PM</strong></div>
              <div className="rk-shot-kpi"><span>Templates</span><strong>6 Presets</strong></div>
              <div className="rk-shot-kpi"><span>Product Sync</span><strong>Live API</strong></div>
            </div>
            <div className="rk-shot-chart-card">
              <div className="rk-shot-chart-head">
                <strong>Routine Quiz Activity</strong>
                <span className="rk-shot-pill">Neon PostgreSQL</span>
              </div>
              <div className="rk-shot-bars">
                {[36, 52, 46, 68, 60, 82, 74, 92, 86, 98].map((h, idx) => (
                  <motion.div
                    key={idx}
                    className="rk-shot-bar"
                    initial={{ height: "12%" }}
                    animate={{ height: `${h}%` }}
                    transition={{ duration: 0.6, delay: idx * 0.04, ease: [0.22, 1, 0.36, 1] }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (type === "builder") {
    const steps = [
      { n: "01", slot: "AM / PM · Cleanse", name: "Cloud Oat Gel Cleanser" },
      { n: "02", slot: "AM · Treat", name: "Vitamin C + Yuzu Dew Serum" },
      { n: "03", slot: "AM / PM · Moisturize", name: "Ceramide Forest Barrier Cream" },
      { n: "04", slot: "AM · Protect", name: "Invisible Mineral Veil SPF 45" },
    ];
    return (
      <div className="rk-shot-window">
        <div className="rk-shot-chrome">
          <span className="rk-dot" /><span className="rk-dot" /><span className="rk-dot" />
          <span className="rk-shot-url">RoutineKit / Routine Builder</span>
        </div>
        <div className="rk-shot-body is-single">
          <div className="rk-shot-builder-head">
            <div>
              <strong>Signature Barrier &amp; Glow Ritual</strong>
              <span>Drag to reorder steps · Linked to Shopify variants</span>
            </div>
            <span className="rk-shot-btn">Published</span>
          </div>
          <div className="rk-shot-step-list">
            {steps.map((s, idx) => (
              <motion.div
                key={s.n}
                className="rk-shot-step"
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: idx * 0.07 }}
              >
                <GripVertical size={14} className="rk-shot-grip" />
                <span className="rk-shot-step-num">{s.n}</span>
                <div className="rk-shot-step-copy">
                  <small>{s.slot}</small>
                  <strong>{s.name}</strong>
                </div>
                <span className="rk-shot-tag">Mapped</span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (type === "appearance") {
    return (
      <div className="rk-shot-window">
        <div className="rk-shot-chrome">
          <span className="rk-dot" /><span className="rk-dot" /><span className="rk-dot" />
          <span className="rk-shot-url">RoutineKit / Appearance &amp; Preview</span>
        </div>
        <div className="rk-shot-body is-split">
          <div className="rk-shot-controls">
            <div className="rk-shot-control-group">
              <small>Active Template</small>
              <div className="rk-shot-swatch-row">
                <span style={{ background: "#1B3B2B" }} />
                <span style={{ background: "#7A9B7E" }} />
                <span style={{ background: "#FAF8F3" }} />
                <span style={{ background: "#FFFFFF" }} />
              </div>
              <strong>Botanical Glow</strong>
            </div>
            <div className="rk-shot-control-group">
              <small>Button Geometry</small>
              <div className="rk-shot-seg">
                <span className="is-active">Pill</span>
                <span>Rounded</span>
                <span>Sharp</span>
              </div>
            </div>
            <div className="rk-shot-control-group">
              <small>Layout Preset</small>
              <div className="rk-shot-seg">
                <span className="is-active">Editorial</span>
                <span>Grid</span>
              </div>
            </div>
          </div>
          <div className="rk-shot-live-card">
            <span className="rk-shot-eyebrow">Live Widget Preview</span>
            <h4>Build Your Personal Routine</h4>
            <p>Tailored AM &amp; PM steps matched to your goals and budget.</p>
            <div className="rk-shot-preview-cta">
              <Sparkles size={13} /> Find My Routine
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rk-shot-window rk-shot-reel">
      <div className="rk-shot-chrome is-dark">
        <span className="rk-dot" /><span className="rk-dot" /><span className="rk-dot" />
        <span className="rk-shot-url">Storefront Demo Reel · Theme App Extension</span>
      </div>
      <div className="rk-reel-stage">
        <div className="rk-reel-flow">
          <motion.div
            className="rk-reel-step"
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
          >
            <Sparkles size={18} />
            <strong>1. Find My Routine</strong>
            <span>Customer clicks storefront button</span>
          </motion.div>
          <div className="rk-reel-arrow" />
          <motion.div
            className="rk-reel-step is-highlight"
            animate={{ y: [0, -7, 0] }}
            transition={{ duration: 3.4, delay: 0.4, repeat: Infinity, ease: "easeInOut" }}
          >
            <SunMoon size={18} />
            <strong>2. Personalized AM / PM</strong>
            <span>Smart goal &amp; budget matching</span>
          </motion.div>
          <div className="rk-reel-arrow" />
          <motion.div
            className="rk-reel-step"
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 3.4, delay: 0.8, repeat: Infinity, ease: "easeInOut" }}
          >
            <ShoppingBag size={18} />
            <strong>3. Add Full Bundle</strong>
            <span>Real Shopify variant IDs to cart</span>
          </motion.div>
        </div>
        <div className="rk-reel-badge">
          <span className="rk-reel-pulse" /> Automated Product Walkthrough
        </div>
      </div>
    </div>
  );
}

export function LiveDemoCarousel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const next = useCallback(() => {
    setIndex((prev) => (prev + 1) % SLIDES.length);
  }, []);

  const prev = useCallback(() => {
    setIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  }, []);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(next, 4800);
    return () => window.clearInterval(timer);
  }, [paused, next]);

  const current = SLIDES[index];

  return (
    <div
      className="rk-carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="rk-carousel-frame">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 12, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.99 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="rk-carousel-slide"
          >
            <SlideVisual type={current.type} />
          </motion.div>
        </AnimatePresence>

        <button
          type="button"
          className="rk-carousel-arrow is-prev"
          onClick={prev}
          aria-label="Previous slide"
        >
          <ChevronLeft size={20} />
        </button>
        <button
          type="button"
          className="rk-carousel-arrow is-next"
          onClick={next}
          aria-label="Next slide"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="rk-carousel-meta">
        <div>
          <span className="rk-carousel-badge">{current.badge}</span>
          <h3>{current.title}</h3>
          <p>{current.caption}</p>
        </div>

        <div className="rk-carousel-controls">
          <button
            type="button"
            className="rk-carousel-play"
            onClick={() => setPaused((v) => !v)}
            aria-label={paused ? "Resume auto-scroll" : "Pause auto-scroll"}
          >
            {paused ? <Play size={14} /> : <Pause size={14} />}
          </button>
          <div className="rk-carousel-dots" role="tablist" aria-label="Demo slides">
            {SLIDES.map((s, i) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`View slide ${i + 1}: ${s.title}`}
                className={`rk-carousel-dot ${i === index ? "is-active" : ""}`}
                onClick={() => setIndex(i)}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
