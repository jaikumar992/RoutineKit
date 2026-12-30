import { useEffect, useRef, useState } from "react";
import { redirect, Form, useActionData, useFetcher, useLoaderData } from "react-router";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ChevronDown,
  Layers,
  Leaf,
  Palette,
  RefreshCw,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  SunMoon,
  TrendingUp,
} from "lucide-react";
import { login } from "../../shopify.server";
import { loginErrorMessage } from "./error.server";
import { ROUTINE_TEMPLATES } from "../../data/templates";
import { InteractiveDemo } from "../../components/marketing/InteractiveDemo";
import { ProductHero3D } from "../../components/marketing/ProductHero3D";
import marketingCss from "../../styles/marketing.css?url";

export const links = () => [{ rel: "stylesheet", href: marketingCss }];

export const loader = async ({ request }) => {
  const url = new URL(request.url);
  if (url.searchParams.get("shop")) {
    throw redirect(`/app?${url.searchParams.toString()}`);
  }
  return { showForm: Boolean(login) };
};

export const action = async ({ request }) => {
  const errors = loginErrorMessage(await login(request));
  return { errors };
};

const FAQ_ITEMS = [
  {
    q: "How does RoutineKit connect to my Shopify products?",
    a: "RoutineKit uses the Shopify GraphQL Admin API to import your live products and variant IDs. Merchants map each product to categories, goals, AM/PM slots, and budget tiers so customers add real variants directly to their Shopify cart.",
  },
  {
    q: "Does the storefront quiz slow down my Shopify theme?",
    a: "No. Our Theme App Extension ships lightweight, zero-dependency JavaScript and CSS that only fetches recommendation data when a shopper interacts with the Find My Routine widget.",
  },
  {
    q: "Can shoppers swap products inside a generated routine?",
    a: "Yes. Every step supports rule-based alternatives so customers can substitute products by texture, budget, or preference before saving, sharing, or adding the full routine to cart.",
  },
  {
    q: "Is RoutineKit compatible with Neon PostgreSQL and Vercel?",
    a: "Yes. The Prisma schema targets PostgreSQL with pooled DATABASE_URL and DIRECT_URL settings, shop-level data isolation, and a clean single-app React Router architecture ready for Vercel deployment.",
  },
  {
    q: "What industries can use RoutineKit?",
    a: "Six ready-to-customize templates are included out of the box: Botanical Glow (skincare), Beauty Blush (makeup), PowerFit (fitness), Pure Hair (haircare), Gentleman (men's grooming), and Daily Essentials (personal care).",
  },
];

export default function LandingPage() {
  const { showForm } = useLoaderData();
  const actionData = useActionData();
  const errors = actionData?.errors;
  const contactFetcher = useFetcher();
  const [openFaq, setOpenFaq] = useState(0);
  const [showLoginDrawer, setShowLoginDrawer] = useState(false);
  const pageRef = useRef(null);

  // Initialize Lenis smooth scroll + GSAP ScrollTrigger parallax (marketing page ONLY)
  useEffect(() => {
    let lenisInstance;
    let rafId = 0;
    let gsapCleanup;

    const prefersReduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    Promise.all([import("lenis"), import("gsap"), import("gsap/ScrollTrigger")])
      .then(([{ default: Lenis }, { gsap }, { ScrollTrigger }]) => {
        gsap.registerPlugin(ScrollTrigger);

        lenisInstance = new Lenis({
          duration: 1.05,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
        });

        const raf = (time) => {
          lenisInstance.raf(time);
          rafId = requestAnimationFrame(raf);
        };
        rafId = requestAnimationFrame(raf);

        lenisInstance.on("scroll", ScrollTrigger.update);

        const ctx = gsap.context(() => {
          gsap.to(".rk-parallax-chip-1", {
            y: -28,
            ease: "none",
            scrollTrigger: {
              trigger: ".rk-hero",
              start: "top top",
              end: "bottom top",
              scrub: 0.6,
            },
          });
          gsap.to(".rk-parallax-chip-2", {
            y: 26,
            ease: "none",
            scrollTrigger: {
              trigger: ".rk-hero",
              start: "top top",
              end: "bottom top",
              scrub: 0.6,
            },
          });
        }, pageRef);

        gsapCleanup = () => ctx.revert();
      })
      .catch(() => {
        // Gracefully skip if animation libs fail to load
      });

    return () => {
      cancelAnimationFrame(rafId);
      gsapCleanup?.();
      lenisInstance?.destroy?.();
    };
  }, []);

  return (
    <div ref={pageRef} className="rk-site">
      {/* Sticky Glass Navigation */}
      <div className="rk-nav-wrap">
        <nav className="rk-nav">
          <a href="#top" className="rk-brand">
            <span className="rk-brand-mark">
              <Leaf size={17} />
            </span>
            <span>RoutineKit</span>
          </a>

          <div className="rk-nav-links">
            <a href="#features">Features</a>
            <a href="#templates">Templates</a>
            <a href="#demo">Live Demo</a>
            <a href="#faq">FAQ</a>
            <a href="#contact">Contact</a>
          </div>

          <div className="rk-nav-actions">
            {showForm && (
              <button
                type="button"
                className="rk-btn rk-btn-primary rk-btn-sm"
                onClick={() => setShowLoginDrawer((v) => !v)}
              >
                Open Shopify App <ArrowRight size={14} />
              </button>
            )}
          </div>
        </nav>

        {showForm && showLoginDrawer && (
          <div
            style={{
              maxWidth: 440,
              margin: "12px auto 0",
              background: "#fff",
              border: "1px solid var(--rk-border-strong)",
              borderRadius: 18,
              padding: 18,
              boxShadow: "var(--rk-shadow-lg)",
            }}
          >
            <Form method="post" style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
              <div style={{ flex: 1 }}>
                <label className="rk-label" htmlFor="shop-login">
                  Shopify Store Domain
                </label>
                <input
                  id="shop-login"
                  className="rk-input"
                  type="text"
                  name="shop"
                  placeholder="your-store.myshopify.com"
                />
                {errors?.shop && (
                  <small style={{ color: "var(--rk-danger)" }}>{errors.shop}</small>
                )}
              </div>
              <button type="submit" className="rk-btn rk-btn-primary">
                Launch
              </button>
            </Form>
          </div>
        )}
      </div>

      {/* Hero Section */}
      <header id="top" className="rk-hero">
        <div className="rk-container">
          <div className="rk-hero-grid">
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="rk-eyebrow">
                <Sparkles size={13} /> Personal Routine Builder for Shopify
              </span>
              <h1 className="rk-h1">
                Turn browsing into curated daily rituals.
              </h1>
              <p className="rk-lead">
                RoutineKit helps Shopify brands guide shoppers to personalized morning
                and evening routines using real products, smart budget rules, and
                one-click add-to-cart bundles.
              </p>

              <div className="rk-hero-cta-row">
                <a href="#demo" className="rk-btn rk-btn-primary" style={{ padding: "12px 22px", borderRadius: 999 }}>
                  Try Interactive Demo <ArrowRight size={15} />
                </a>
                <a href="#templates" className="rk-btn rk-btn-secondary" style={{ padding: "12px 22px", borderRadius: 999 }}>
                  Explore 6 Templates
                </a>
              </div>

              <div className="rk-hero-trust">
                <div>
                  <strong>AM + PM</strong>
                  <span>Split rituals with swaps</span>
                </div>
                <div>
                  <strong>6 Verticals</strong>
                  <span>Ready-to-brand templates</span>
                </div>
                <div>
                  <strong>Real Cart</strong>
                  <span>Live Shopify variant IDs</span>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1], delay: 0.08 }}
              className="rk-hero-stage"
            >
              <div className="rk-float-chip rk-float-chip-1 rk-parallax-chip-1">
                <SunMoon size={15} /> 96% Routine Match
              </div>
              <ProductHero3D />
              <div className="rk-float-chip rk-float-chip-2 rk-parallax-chip-2">
                <ShoppingCart size={15} /> Complete Bundle Added
              </div>
            </motion.div>
          </div>
        </div>
      </header>

      {/* Animated Bento Features */}
      <section id="features" className="rk-section rk-section-alt">
        <div className="rk-container">
          <div style={{ maxWidth: 640 }}>
            <span className="rk-eyebrow">Built for Conversion & Retention</span>
            <h2 className="rk-h2">
              Everything merchants need to launch high-converting routines.
            </h2>
          </div>

          <div className="rk-bento">
            <motion.div
              className="rk-bento-card rk-bento-dark rk-col-7"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5 }}
            >
              <div>
                <div className="rk-bento-icon"><SlidersHorizontal size={20} /></div>
                <h3>Rule-Based Recommendation Engine</h3>
                <p>
                  Match every shopper to the right routine step based on goals, skin or
                  hair profile, budget ceiling, live inventory availability, and custom
                  merchant priority rules.
                </p>
              </div>
              <div style={{ marginTop: 22, display: "flex", gap: 8, flexWrap: "wrap" }}>
                <span className="rk-badge" style={{ background: "rgba(255,255,255,0.12)", color: "#e5f2e6" }}>Goal Scoring</span>
                <span className="rk-badge" style={{ background: "rgba(255,255,255,0.12)", color: "#e5f2e6" }}>Budget Flex</span>
                <span className="rk-badge" style={{ background: "rgba(255,255,255,0.12)", color: "#e5f2e6" }}>Exclusion Rules</span>
              </div>
            </motion.div>

            <motion.div
              className="rk-bento-card rk-bento-sage rk-col-5"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: 0.06 }}
            >
              <div className="rk-bento-icon"><Layers size={20} /></div>
              <h3>Drag-and-Drop Routine Builder</h3>
              <p>
                Compose multi-step AM/PM regimens, reorder steps with instant drag-and-drop,
                duplicate templates, and publish straight to your storefront widget.
              </p>
            </motion.div>

            <motion.div
              className="rk-bento-card rk-col-4"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5 }}
            >
              <div className="rk-bento-icon"><Palette size={20} /></div>
              <h3>Real-Time Brand Styling</h3>
              <p>
                Customize colors, typography, button geometry, card radius, and layouts
                with an instant side-by-side preview.
              </p>
            </motion.div>

            <motion.div
              className="rk-bento-card rk-col-4"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: 0.06 }}
            >
              <div className="rk-bento-icon"><RefreshCw size={20} /></div>
              <h3>Smart Product Swapping</h3>
              <p>
                Let shoppers swap individual routine items with curated alternatives while
                preserving their budget and AM/PM order.
              </p>
            </motion.div>

            <motion.div
              className="rk-bento-card rk-col-4"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: 0.12 }}
            >
              <div className="rk-bento-icon"><TrendingUp size={20} /></div>
              <h3>Actionable Analytics</h3>
              <p>
                Track quiz starts, completions, saved routines, swap rates, and attributed
                add-to-cart revenue across every vertical.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Industry & Templates Section */}
      <section id="templates" className="rk-section">
        <div className="rk-container">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 16 }}>
            <div style={{ maxWidth: 620 }}>
              <span className="rk-eyebrow">Six Vertical Templates</span>
              <h2 className="rk-h2">Tailored aesthetics for every shopping ritual.</h2>
            </div>
            <p style={{ margin: 0, color: "var(--rk-ink-muted)", maxWidth: 320, fontSize: 14 }}>
              Switch between six crafted presets in one click and tailor every token to
              match your storefront theme.
            </p>
          </div>

          <div className="rk-industry-grid">
            {ROUTINE_TEMPLATES.map((tpl, idx) => (
              <motion.div
                key={tpl.id}
                className="rk-industry-card"
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: idx * 0.04 }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span className="rk-badge rk-badge-sage">{tpl.categoryLabel}</span>
                  <div className="rk-swatch-bar">
                    {tpl.swatchColors.map((c) => (
                      <span key={c} style={{ background: c }} />
                    ))}
                  </div>
                </div>
                <div>
                  <h3 style={{ margin: "0 0 6px", fontSize: 20, color: "var(--rk-forest)" }}>
                    {tpl.name}
                  </h3>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.5, color: "var(--rk-ink-muted)" }}>
                    {tpl.tagline}
                  </p>
                </div>
                <div className="rk-step-chips">
                  {tpl.previewSteps.map((st) => (
                    <span key={st} className="rk-step-chip">
                      {st}
                    </span>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Live Demo */}
      <section id="demo" className="rk-section rk-section-alt">
        <div className="rk-container">
          <div style={{ maxWidth: 660 }}>
            <span className="rk-eyebrow">Live Storefront Simulator</span>
            <h2 className="rk-h2">Experience RoutineKit in action.</h2>
            <p className="rk-lead" style={{ fontSize: 15.5, marginTop: 12 }}>
              Select a category, pick your goals, set a budget, toggle AM/PM steps, and
              swap products to preview how your customers shop.
            </p>
          </div>
          <InteractiveDemo />
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="rk-section">
        <div className="rk-container" style={{ maxWidth: 860 }}>
          <div style={{ textAlign: "center" }}>
            <span className="rk-eyebrow">Questions & Answers</span>
            <h2 className="rk-h2">Built for modern Shopify teams.</h2>
          </div>

          <div className="rk-faq-list">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="rk-faq-item">
                  <button
                    type="button"
                    className="rk-faq-btn"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      size={18}
                      style={{
                        transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                        transition: "transform 0.2s ease",
                        flexShrink: 0,
                      }}
                    />
                  </button>
                  {isOpen && <div className="rk-faq-body">{item.a}</div>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="rk-section" style={{ paddingTop: 16 }}>
        <div className="rk-container">
          <div className="rk-contact-box">
            <div>
              <span
                className="rk-eyebrow"
                style={{ background: "rgba(255,255,255,0.14)", color: "#e5f2e6" }}
              >
                Get In Touch
              </span>
              <h2 className="rk-h2" style={{ color: "#fff" }}>
                Ready to design your store’s signature routine?
              </h2>
              <p style={{ color: "rgba(255,255,255,0.78)", fontSize: 15.5, lineHeight: 1.6 }}>
                Send us your storefront details and goals. Our team will share setup tips
                for your product catalog and Theme App Extension.
              </p>
            </div>

            <div className="rk-contact-form">
              <contactFetcher.Form method="post" action="/api/contact">
                <div className="rk-field">
                  <label className="rk-label" htmlFor="c-name">Your Name</label>
                  <input id="c-name" name="name" className="rk-input" required placeholder="Alex Morgan" />
                </div>
                <div className="rk-field">
                  <label className="rk-label" htmlFor="c-email">Work Email</label>
                  <input id="c-email" name="email" type="email" className="rk-input" required placeholder="alex@brand.com" />
                </div>
                <div className="rk-field">
                  <label className="rk-label" htmlFor="c-store">Shopify Store URL (Optional)</label>
                  <input id="c-store" name="storeUrl" className="rk-input" placeholder="brand.myshopify.com" />
                </div>
                <div className="rk-field">
                  <label className="rk-label" htmlFor="c-msg">How can we help?</label>
                  <textarea id="c-msg" name="message" rows={3} className="rk-textarea" required placeholder="Tell us about your routine goals..." />
                </div>

                {contactFetcher.data?.ok && (
                  <p style={{ color: "#1e6338", fontSize: 13, fontWeight: 600, marginBottom: 12 }}>
                    {contactFetcher.data.message}
                  </p>
                )}
                {contactFetcher.data?.error && (
                  <p style={{ color: "var(--rk-danger)", fontSize: 13, marginBottom: 12 }}>
                    {contactFetcher.data.error}
                  </p>
                )}

                <button type="submit" className="rk-btn rk-btn-primary" style={{ width: "100%" }}>
                  {contactFetcher.state === "submitting" ? "Sending..." : "Send Message"}
                </button>
              </contactFetcher.Form>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="rk-footer">
        <div
          className="rk-container"
          style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12, alignItems: "center" }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--rk-forest)", fontWeight: 700 }}>
            <Leaf size={16} /> RoutineKit — Personal Routine Builder
          </div>
          <div>Built for Shopify · React Router · Prisma · Neon PostgreSQL</div>
        </div>
      </footer>
    </div>
  );
}
