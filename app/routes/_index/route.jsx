import { useEffect, useRef, useState } from "react";
import { redirect, Form, useActionData, useLoaderData } from "react-router";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Eye,
  Layers,
  Leaf,
  Palette,
  ShoppingBag,
  Sparkles,
  SunMoon,
  X,
} from "lucide-react";
import { login } from "../../shopify.server";
import { loginErrorMessage } from "./error.server";
import { ROUTINE_TEMPLATES } from "../../data/templates";
import { ProductHero3D } from "../../components/marketing/ProductHero3D";
import { LiveDemoCarousel } from "../../components/marketing/LiveDemoCarousel";
import marketingCss from "../../styles/marketing.css?url";

export const links = () => [{ rel: "stylesheet", href: marketingCss }];

const TEMPLATE_IMAGES = {
  "botanical-glow": "/images/templates/botanical-glow.jpg",
  "beauty-blush": "/images/templates/beauty-blush.jpg",
  "power-fit": "/images/templates/power-fit.jpg",
  "pure-hair": "/images/templates/pure-hair.jpg",
  gentleman: "/images/templates/gentleman.jpg",
  "daily-essentials": "/images/templates/daily-essentials.jpg",
};

function ShopifyIcon({ size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M17.9 5.3c-.1-.5-.5-.8-.9-.8h-1.6c-.2-1.4-1.2-2.5-2.6-2.5-.8 0-1.5.3-2 .9-.4-.2-.8-.3-1.2-.3-1.1 0-2 .8-2.3 1.9H5.6c-.4 0-.8.3-.9.8L3 19.6c0 .2 0 .4.2.6.1.2.4.3.6.3h16.4c.2 0 .4-.1.6-.3.1-.2.2-.4.2-.6L17.9 5.3z"
        fill="#5C9E42"
      />
      <path
        d="M12.8 3.3c.7 0 1.2.5 1.4 1.2h-2.8c.2-.7.7-1.2 1.4-1.2z"
        fill="#E8F5E3"
      />
      <path
        d="M13.9 10.6c-.5-.3-1.2-.4-1.8-.2-.7.2-1.1.7-1.1 1.3 0 .8.6 1.2 1.4 1.6.7.3 1 .6 1 1 0 .5-.4.8-1 .8-.6 0-1.2-.3-1.6-.6l-.6 1.3c.5.4 1.3.7 2.1.7 1.6 0 2.7-.9 2.7-2.2 0-.9-.6-1.5-1.6-1.9-.6-.3-.9-.5-.9-.9 0-.3.3-.6.8-.6.4 0 .9.1 1.2.3l.4-1.1z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export const loader = async ({ request }) => {
  const url = new URL(request.url);
  if (url.searchParams.get("shop")) {
    throw redirect(`/app?${url.searchParams.toString()}`);
  }
  return { showForm: Boolean(login) };
};

export const action = async ({ request }) => {
  const incoming = await request.formData();
  const rawInput = String(incoming.get("shop") || "").trim().toLowerCase();

  let normalizedShop = rawInput;
  if (normalizedShop) {
    // Strip protocol, paths, and any duplicate .myshopify.com suffix
    normalizedShop = normalizedShop
      .replace(/^https?:\/\//, "")
      .replace(/\/.*$/, "")
      .replace(/\.myshopify\.com$/i, "")
      .trim();
    if (normalizedShop) {
      normalizedShop = `${normalizedShop}.myshopify.com`;
    }
  }

  const forwarded = new URLSearchParams();
  forwarded.set("shop", normalizedShop);

  const authRequest = new Request(request.url, {
    method: "POST",
    headers: {
      ...Object.fromEntries(request.headers.entries()),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: forwarded.toString(),
  });

  const errors = loginErrorMessage(await login(authRequest));
  return { errors, submitted: rawInput };
};

export default function LandingPage() {
  const { showForm } = useLoaderData();
  const actionData = useActionData();
  const errors = actionData?.errors;
  const [shopSlug, setShopSlug] = useState("");
  const [previewTemplate, setPreviewTemplate] = useState(null);
  const heroRef = useRef(null);

  // Subtle scroll parallax on floating cards in the hero 3D stage
  useEffect(() => {
    const prefersReduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let cleanup;
    Promise.all([import("gsap"), import("gsap/ScrollTrigger")])
      .then(([{ gsap }, { ScrollTrigger }]) => {
        gsap.registerPlugin(ScrollTrigger);
        const ctx = gsap.context(() => {
          gsap.to(".rk-float-top", {
            y: -22,
            ease: "none",
            scrollTrigger: {
              trigger: ".rk-home-section",
              start: "top top",
              end: "bottom top",
              scrub: 0.6,
            },
          });
          gsap.to(".rk-float-bottom", {
            y: 22,
            ease: "none",
            scrollTrigger: {
              trigger: ".rk-home-section",
              start: "top top",
              end: "bottom top",
              scrub: 0.6,
            },
          });
        }, heroRef);
        cleanup = () => ctx.revert();
      })
      .catch(() => {});

    return () => cleanup?.();
  }, []);

  return (
    <div ref={heroRef} className="rk-site">
      {/* Minimal Navbar: Logo + Home, Templates, Live Demo */}
      <div className="rk-nav-wrap">
        <nav className="rk-nav" aria-label="Main navigation">
          <a href="#home" className="rk-brand">
            <span className="rk-brand-mark">
              <Leaf size={17} />
            </span>
            <span>RoutineKit</span>
          </a>

          <div className="rk-nav-links">
            <a href="#home">Home</a>
            <a href="#templates">Templates</a>
            <a href="#live-demo">Live Demo</a>
          </div>
        </nav>
      </div>

      {/* SECTION 1: Home — Full-Screen 50/50 Split Hero */}
      <section id="home" className="rk-home-section">
        <div className="rk-container" style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between" }}>
          <div className="rk-hero-split">
            {/* Left Side: Headline, Description, Directly Visible Shopify Login Card */}
            <motion.div
              className="rk-hero-left"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="rk-pill-eyebrow">
                <Sparkles size={13} /> Personal Routine Builder for Shopify
              </span>

              <h1 className="rk-hero-h1">
                Better routines.
                <br />
                Smarter shopping.
              </h1>

              <p className="rk-hero-desc">
                Guide every shopper to a personalized morning and evening routine
                matched to real Shopify products, goals, and budgets.
              </p>

              {showForm && (
                <div className="rk-login-card">
                  <div className="rk-login-head">
                    <span className="rk-shopify-badge">
                      <ShopifyIcon size={20} />
                    </span>
                    <div>
                      <strong>Connect your Shopify store</strong>
                      <span>Launch RoutineKit directly inside Shopify Admin</span>
                    </div>
                  </div>

                  <Form method="post">
                    <div className="rk-domain-wrap">
                      <input
                        id="shop"
                        name="shop"
                        type="text"
                        className="rk-domain-input"
                        placeholder="your-store"
                        value={shopSlug}
                        onChange={(e) =>
                          setShopSlug(
                            e.target.value.replace(/\.myshopify\.com$/i, ""),
                          )
                        }
                        autoComplete="off"
                        aria-label="Shopify store subdomain"
                      />
                      <span className="rk-domain-suffix">.myshopify.com</span>
                    </div>

                    {errors?.shop && (
                      <p className="rk-login-error">{errors.shop}</p>
                    )}

                    <button type="submit" className="rk-connect-btn">
                      <ShopifyIcon size={18} />
                      <span>Connect Shopify Store</span>
                      <ArrowRight size={16} />
                    </button>
                  </Form>
                </div>
              )}
            </motion.div>

            {/* Right Side: Animated 3D Skincare Products + Floating Cards */}
            <motion.div
              className="rk-hero-stage"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.72, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="rk-float-card rk-float-top">
                <span className="rk-float-card-icon">
                  <SunMoon size={16} />
                </span>
                <div>
                  <strong>AM &amp; PM Rituals</strong>
                  <small>Tailored step-by-step</small>
                </div>
              </div>

              <ProductHero3D />

              <div className="rk-float-card rk-float-bottom">
                <span className="rk-float-card-icon">
                  <ShoppingBag size={16} />
                </span>
                <div>
                  <strong>One-Click Bundle</strong>
                  <small>Real Shopify variants</small>
                </div>
              </div>
            </motion.div>
          </div>

          {/* 3 Minimal Feature Highlights Below Hero */}
          <motion.div
            className="rk-hero-highlights"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.18 }}
          >
            <div className="rk-highlight-item">
              <span className="rk-highlight-icon">
                <Layers size={18} />
              </span>
              <div>
                <strong>6 Premium Templates</strong>
                <span>Skincare, hair, makeup, fitness &amp; more</span>
              </div>
            </div>

            <div className="rk-highlight-item">
              <span className="rk-highlight-icon">
                <Palette size={18} />
              </span>
              <div>
                <strong>Easy Customization</strong>
                <span>Colors, fonts, layouts &amp; live preview</span>
              </div>
            </div>

            <div className="rk-highlight-item">
              <span className="rk-highlight-icon">
                <ShoppingBag size={18} />
              </span>
              <div>
                <strong>Smart Product Bundles</strong>
                <span>Add complete routines straight to cart</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION 2: 6 Premium Image-Based Template Cards */}
      <section id="templates" className="rk-section rk-section-white">
        <div className="rk-container">
          <div className="rk-section-head">
            <span className="rk-pill-eyebrow">Templates</span>
            <h2 className="rk-h2">Six crafted templates for every routine.</h2>
            <p className="rk-section-sub">
              Start with an industry-ready aesthetic and tailor colors, fonts,
              buttons, and layouts to match your storefront.
            </p>
          </div>

          <div className="rk-tpl-grid">
            {ROUTINE_TEMPLATES.map((tpl, idx) => (
              <motion.article
                key={tpl.id}
                className="rk-tpl-card"
                style={{
                  background: tpl.appearance.backgroundColor,
                  borderColor: tpl.appearance.accentColor,
                }}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: idx * 0.05 }}
              >
                <div className="rk-tpl-media">
                  <img
                    src={TEMPLATE_IMAGES[tpl.id]}
                    alt={`${tpl.name} ${tpl.categoryLabel} routine template`}
                    loading="lazy"
                  />
                  <span
                    className="rk-tpl-cat-pill"
                    style={{ background: tpl.appearance.primaryColor }}
                  >
                    {tpl.categoryLabel}
                  </span>
                </div>

                <div className="rk-tpl-body">
                  <div className="rk-tpl-top">
                    <h3
                      style={{
                        color: tpl.appearance.textColor,
                        fontFamily: tpl.appearance.headingFontFamily,
                      }}
                    >
                      {tpl.name}
                    </h3>
                    <div className="rk-tpl-swatches">
                      {tpl.swatchColors.map((color) => (
                        <span key={color} style={{ background: color }} />
                      ))}
                    </div>
                  </div>

                  <p style={{ color: tpl.appearance.mutedTextColor }}>
                    {tpl.tagline}
                  </p>

                  <div className="rk-tpl-footer">
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: tpl.appearance.secondaryColor,
                      }}
                    >
                      {tpl.previewSteps.length} steps included
                    </span>
                    <button
                      type="button"
                      className="rk-tpl-preview-btn"
                      style={{ background: tpl.appearance.primaryColor }}
                      onClick={() => setPreviewTemplate(tpl)}
                    >
                      <Eye size={14} /> Preview
                    </button>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3: Auto-Scrolling Live Demo Carousel */}
      <section id="live-demo" className="rk-section">
        <div className="rk-container">
          <div className="rk-section-head">
            <span className="rk-pill-eyebrow">Live Demo</span>
            <h2 className="rk-h2">See RoutineKit inside Shopify.</h2>
            <p className="rk-section-sub">
              Explore the dashboard, drag-and-drop routine builder, real-time
              appearance editor, and storefront walkthrough.
            </p>
          </div>

          <LiveDemoCarousel />
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="rk-footer-min">
        <div
          className="rk-container"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              color: "var(--rk-forest)",
              fontWeight: 700,
            }}
          >
            <Leaf size={15} /> RoutineKit
          </span>
          <span>Personal Routine Builder for Shopify</span>
        </div>
      </footer>

      {/* Template Preview Modal */}
      <AnimatePresence>
        {previewTemplate && (
          <motion.div
            className="rk-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreviewTemplate(null)}
          >
            <motion.div
              className="rk-modal-panel"
              style={{ background: previewTemplate.appearance.backgroundColor }}
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="rk-modal-close"
                aria-label="Close template preview"
                onClick={() => setPreviewTemplate(null)}
              >
                <X size={18} />
              </button>

              <div className="rk-modal-img">
                <img
                  src={TEMPLATE_IMAGES[previewTemplate.id]}
                  alt={previewTemplate.name}
                />
              </div>

              <div className="rk-modal-content">
                <span
                  style={{
                    fontSize: 11.5,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                    color: previewTemplate.appearance.secondaryColor,
                  }}
                >
                  {previewTemplate.categoryLabel} Template
                </span>
                <h3
                  style={{
                    margin: 0,
                    fontSize: 28,
                    fontFamily: previewTemplate.appearance.headingFontFamily,
                    color: previewTemplate.appearance.textColor,
                  }}
                >
                  {previewTemplate.name}
                </h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: 14,
                    lineHeight: 1.55,
                    color: previewTemplate.appearance.mutedTextColor,
                  }}
                >
                  {previewTemplate.description}
                </p>

                <div className="rk-modal-steps">
                  {previewTemplate.previewSteps.map((step, i) => (
                    <div
                      key={step}
                      className="rk-modal-step-row"
                      style={{
                        background: previewTemplate.appearance.surfaceColor,
                        color: previewTemplate.appearance.textColor,
                        border: `1px solid ${previewTemplate.appearance.accentColor}`,
                      }}
                    >
                      <span
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 999,
                          background: previewTemplate.appearance.accentColor,
                          color: previewTemplate.appearance.primaryColor,
                          display: "grid",
                          placeItems: "center",
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        {i + 1}
                      </span>
                      <span>{step}</span>
                      <Check
                        size={14}
                        style={{
                          marginLeft: "auto",
                          color: previewTemplate.appearance.primaryColor,
                        }}
                      />
                    </div>
                  ))}
                </div>

                <a
                  href="#home"
                  onClick={() => setPreviewTemplate(null)}
                  className="rk-tpl-preview-btn"
                  style={{
                    background: previewTemplate.appearance.primaryColor,
                    marginTop: "auto",
                    justifyContent: "center",
                    padding: "12px 18px",
                    textDecoration: "none",
                  }}
                >
                  Use {previewTemplate.name} in Shopify <ArrowRight size={15} />
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
