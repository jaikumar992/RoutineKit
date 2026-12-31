import { useState } from "react";
import { Link, useLoaderData } from "react-router";
import type { LoaderFunctionArgs } from "react-router";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Crown, Eye, Lock, X } from "lucide-react";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import { getShopBillingStatus } from "../lib/billing.server";
import { ROUTINE_TEMPLATES } from "../data/templates";
import { getCategoryPresetByTemplate } from "../data/category-presets";
import type { RoutineTemplate } from "../types/routine";
import adminCss from "../styles/admin.css?url";

export const links = () => [{ rel: "stylesheet", href: adminCss }];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session, billing } = await authenticate.admin(request);
  const billingStatus = await getShopBillingStatus(billing, session.shop);

  return {
    planId: billingStatus.planId,
    planName: billingStatus.plan.name,
    allowedTemplateIds: billingStatus.plan.allowedTemplateIds,
  };
};

export default function TemplatesPage() {
  const { planName, allowedTemplateIds } = useLoaderData<typeof loader>();
  const [preview, setPreview] = useState<RoutineTemplate | null>(null);

  return (
    <div className="rk-adm-wrap">
      <div className="rk-adm-hero">
        <div>
          <h1 className="rk-adm-title">Templates</h1>
          <p className="rk-adm-sub">
            Six visual templates designed for each category. Click <strong>Use Template</strong> to launch the automatic Routine Builder preselected.
          </p>
        </div>
        <span className="rk-badge rk-badge-sage">
          <Crown size={12} /> {planName} Plan · {allowedTemplateIds.length} / 6 unlocked
        </span>
      </div>

      <div className="rk-tmpl-grid">
        {ROUTINE_TEMPLATES.map((tpl) => {
          const preset = getCategoryPresetByTemplate(tpl.id);
          const unlocked = allowedTemplateIds.includes(tpl.id);

          return (
            <div
              key={tpl.id}
              className="rk-tmpl-card"
              style={{
                background: tpl.appearance.backgroundColor,
                borderColor: tpl.appearance.accentColor,
              }}
            >
              <div className="rk-tmpl-img">
                <img src={preset.image} alt={`${tpl.name} ${tpl.categoryLabel}`} />
                <span
                  style={{
                    position: "absolute",
                    top: 12,
                    left: 12,
                    padding: "4px 11px",
                    borderRadius: 999,
                    background: tpl.appearance.primaryColor,
                    color: "#fff",
                    fontSize: 11,
                    fontWeight: 650,
                  }}
                >
                  {tpl.categoryLabel}
                </span>
                {!unlocked && (
                  <span className="rk-tmpl-lock">
                    <Lock size={11} /> Basic / Pro
                  </span>
                )}
              </div>

              <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 10, flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <h2
                    style={{
                      margin: 0,
                      fontSize: 19,
                      color: tpl.appearance.textColor,
                      fontFamily: tpl.appearance.headingFontFamily,
                    }}
                  >
                    {tpl.name}
                  </h2>
                  <div style={{ display: "flex", gap: 4 }}>
                    {tpl.swatchColors.map((c) => (
                      <span
                        key={c}
                        style={{
                          width: 14,
                          height: 14,
                          borderRadius: 999,
                          background: c,
                          border: "1px solid rgba(0,0,0,0.14)",
                        }}
                      />
                    ))}
                  </div>
                </div>

                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: tpl.appearance.mutedTextColor }}>
                  {tpl.tagline}
                </p>

                <div style={{ display: "flex", gap: 8, marginTop: "auto", paddingTop: 10 }}>
                  <button
                    type="button"
                    className="rk-btn rk-btn-secondary rk-btn-sm"
                    onClick={() => setPreview(tpl)}
                  >
                    <Eye size={13} /> Preview
                  </button>

                  {unlocked ? (
                    <Link
                      to={`/app/routines?template=${tpl.id}`}
                      className="rk-btn rk-btn-primary rk-btn-sm"
                      style={{ flex: 1, background: tpl.appearance.primaryColor }}
                    >
                      Use Template <ArrowRight size={13} />
                    </Link>
                  ) : (
                    <Link
                      to="/app/plans"
                      className="rk-btn rk-btn-secondary rk-btn-sm"
                      style={{ flex: 1 }}
                    >
                      <Lock size={12} /> Upgrade to Unlock
                    </Link>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Preview Modal */}
      <AnimatePresence>
        {preview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreview(null)}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 100,
              background: "rgba(20, 34, 27, 0.54)",
              backdropFilter: "blur(6px)",
              display: "grid",
              placeItems: "center",
              padding: 20,
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: 680,
                borderRadius: 24,
                overflow: "hidden",
                background: preview.appearance.backgroundColor,
                border: `1.5px solid ${preview.appearance.accentColor}`,
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                position: "relative",
                boxShadow: "0 30px 70px rgba(0,0,0,0.28)",
              }}
            >
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setPreview(null)}
                style={{
                  position: "absolute",
                  top: 12,
                  right: 12,
                  width: 34,
                  height: 34,
                  borderRadius: 999,
                  border: "1px solid rgba(0,0,0,0.12)",
                  background: "#fff",
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                  zIndex: 2,
                }}
              >
                <X size={16} />
              </button>

              <img
                src={getCategoryPresetByTemplate(preview.id).image}
                alt={preview.name}
                style={{ width: "100%", height: "100%", objectFit: "cover", minHeight: 300 }}
              />

              <div style={{ padding: 26, display: "flex", flexDirection: "column", gap: 12 }}>
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: preview.appearance.secondaryColor }}>
                  {preview.categoryLabel}
                </span>
                <h3 style={{ margin: 0, fontSize: 24, fontFamily: preview.appearance.headingFontFamily, color: preview.appearance.textColor }}>
                  {preview.name}
                </h3>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.5, color: preview.appearance.mutedTextColor }}>
                  {preview.description}
                </p>

                <div style={{ display: "grid", gap: 6, marginTop: 4 }}>
                  {preview.previewSteps.map((st, idx) => (
                    <div
                      key={st}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "8px 10px",
                        borderRadius: 10,
                        background: preview.appearance.surfaceColor,
                        border: `1px solid ${preview.appearance.accentColor}`,
                        fontSize: 12.5,
                        fontWeight: 600,
                      }}
                    >
                      <span
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: 999,
                          background: preview.appearance.accentColor,
                          color: preview.appearance.primaryColor,
                          display: "grid",
                          placeItems: "center",
                          fontSize: 11,
                        }}
                      >
                        {idx + 1}
                      </span>
                      {st}
                      <Check size={13} style={{ marginLeft: "auto", color: preview.appearance.primaryColor }} />
                    </div>
                  ))}
                </div>

                {allowedTemplateIds.includes(preview.id) ? (
                  <Link
                    to={`/app/routines?template=${preview.id}`}
                    className="rk-btn rk-btn-primary"
                    style={{ marginTop: "auto", background: preview.appearance.primaryColor }}
                  >
                    Use Template <ArrowRight size={14} />
                  </Link>
                ) : (
                  <Link
                    to="/app/plans"
                    className="rk-btn rk-btn-secondary"
                    style={{ marginTop: "auto" }}
                  >
                    <Lock size={13} /> Upgrade to Unlock
                  </Link>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export const headers = (headersArgs: Parameters<typeof boundary.headers>[0]) =>
  boundary.headers(headersArgs);
