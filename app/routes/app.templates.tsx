import { Link, useFetcher, useLoaderData } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { Check, Palette } from "lucide-react";
import { authenticate } from "../shopify.server";
import {
  getShopConfig,
  hasDatabaseConfigured,
  updateShopConfig,
} from "../lib/db-service.server";
import { ROUTINE_TEMPLATES, getTemplateById } from "../data/templates";
import { AdminHeader } from "../components/admin/AdminHeader";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const config = await getShopConfig(session.shop);
  return {
    activeTemplateId: config.activeTemplateId,
    isDemoMode: !hasDatabaseConfigured(),
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const formData = await request.formData();
  const templateId = String(formData.get("templateId") || "botanical-glow");
  const tpl = getTemplateById(templateId);

  await updateShopConfig(session.shop, {
    activeTemplateId: tpl.id,
    appearance: { ...tpl.appearance },
  });

  return { ok: true, templateId: tpl.id, message: `Applied template: ${tpl.name}` };
};

export default function TemplatesPage() {
  const { activeTemplateId, isDemoMode } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();

  return (
    <div className="rk-admin-page">
      <AdminHeader
        title="Template Gallery"
        subtitle="Six customizable industry templates ready for your Shopify storefront."
        isDemoMode={isDemoMode}
        actions={
          <Link to="/app/appearance" className="rk-btn rk-btn-secondary">
            <Palette size={15} /> Customize Active Template
          </Link>
        }
      />

      {fetcher.data?.message && (
        <div
          className="rk-card"
          style={{
            marginBottom: 14,
            padding: "10px 16px",
            background: "var(--rk-sage-tint)",
            color: "var(--rk-forest)",
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {fetcher.data.message}
        </div>
      )}

      <div className="rk-grid-3">
        {ROUTINE_TEMPLATES.map((tpl) => {
          const isActive = activeTemplateId === tpl.id;
          return (
            <div
              key={tpl.id}
              className="rk-card"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 14,
                borderColor: isActive ? "var(--rk-forest)" : undefined,
                borderWidth: isActive ? 2 : 1,
              }}
            >
              {/* Visual Preview Banner */}
              <div
                style={{
                  borderRadius: 12,
                  padding: 16,
                  background: tpl.appearance.backgroundColor,
                  border: `1px solid ${tpl.appearance.accentColor}`,
                  color: tpl.appearance.textColor,
                  minHeight: 120,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      color: tpl.appearance.secondaryColor,
                    }}
                  >
                    {tpl.categoryLabel}
                  </span>
                  <div style={{ display: "flex", gap: 4 }}>
                    {tpl.swatchColors.map((c) => (
                      <span
                        key={c}
                        style={{
                          width: 14,
                          height: 14,
                          borderRadius: 999,
                          background: c,
                          border: "1px solid rgba(0,0,0,0.12)",
                        }}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <div
                    style={{
                      fontSize: 18,
                      fontWeight: 600,
                      fontFamily: tpl.appearance.headingFontFamily,
                      marginBottom: 8,
                    }}
                  >
                    {tpl.name}
                  </div>
                  <div
                    style={{
                      display: "inline-block",
                      padding: "6px 12px",
                      fontSize: 11.5,
                      fontWeight: 600,
                      background: tpl.appearance.primaryColor,
                      color: "#fff",
                      borderRadius:
                        tpl.appearance.buttonStyle === "pill"
                          ? 999
                          : tpl.appearance.buttonStyle === "sharp"
                            ? 4
                            : 8,
                    }}
                  >
                    Find My Routine
                  </div>
                </div>
              </div>

              <div>
                <p style={{ margin: "0 0 10px", fontSize: 13, color: "var(--rk-ink-muted)", lineHeight: 1.5 }}>
                  {tpl.description}
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {tpl.previewSteps.map((s) => (
                    <span key={s} className="rk-badge rk-badge-draft">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div style={{ marginTop: "auto", display: "flex", gap: 8 }}>
                <fetcher.Form method="post" style={{ flex: 1 }}>
                  <input type="hidden" name="templateId" value={tpl.id} />
                  <button
                    type="submit"
                    className={`rk-btn ${isActive ? "rk-btn-secondary" : "rk-btn-primary"}`}
                    style={{ width: "100%" }}
                  >
                    {isActive ? (
                      <>
                        <Check size={14} /> Active Template
                      </>
                    ) : (
                      "Apply Template"
                    )}
                  </button>
                </fetcher.Form>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
