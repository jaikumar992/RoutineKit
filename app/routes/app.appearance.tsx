import { useState } from "react";
import { useFetcher, useLoaderData } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { Save, ShoppingBag, Sparkles, Sun } from "lucide-react";
import { authenticate } from "../shopify.server";
import {
  getShopConfig,
  hasDatabaseConfigured,
  updateShopConfig,
} from "../lib/db-service.server";
import { AdminHeader } from "../components/admin/AdminHeader";
import type { AppearanceConfig } from "../types/routine";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const config = await getShopConfig(session.shop);
  return { config, isDemoMode: !hasDatabaseConfigured() };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const formData = await request.formData();
  const raw = String(formData.get("appearance") || "{}");
  const buttonText = String(formData.get("buttonText") || "Find My Routine");
  const appearance = JSON.parse(raw) as AppearanceConfig;

  await updateShopConfig(session.shop, { appearance, buttonText });
  return { ok: true, message: "Appearance settings saved and ready for storefront." };
};

export default function AppearancePage() {
  const { config, isDemoMode } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const [appearance, setAppearance] = useState<AppearanceConfig>(config.appearance);
  const [buttonText, setButtonText] = useState(config.buttonText);

  const btnRadius =
    appearance.buttonStyle === "pill"
      ? 999
      : appearance.buttonStyle === "sharp"
        ? 4
        : 10;

  const handleSave = () => {
    fetcher.submit(
      { appearance: JSON.stringify(appearance), buttonText },
      { method: "post" },
    );
  };

  return (
    <div className="rk-admin-page">
      <AdminHeader
        title="Appearance & Live Preview"
        subtitle="Customize colors, typography, buttons, layouts, and animations with instant preview."
        isDemoMode={isDemoMode}
        actions={
          <button type="button" className="rk-btn rk-btn-primary" onClick={handleSave}>
            <Save size={15} /> Save Appearance
          </button>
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

      <div className="rk-grid-asymmetric" style={{ alignItems: "start" }}>
        {/* Controls */}
        <div className="rk-card">
          <h2 className="rk-card-title" style={{ marginBottom: 14 }}>
            Brand Design Tokens
          </h2>

          <div className="rk-field">
            <label className="rk-label">Storefront Button Text</label>
            <input
              className="rk-input"
              value={buttonText}
              onChange={(e) => setButtonText(e.target.value)}
            />
          </div>

          <div className="rk-grid-2">
            {(
              [
                ["primaryColor", "Primary Color"],
                ["secondaryColor", "Secondary Color"],
                ["backgroundColor", "Canvas Background"],
                ["surfaceColor", "Card Surface"],
                ["textColor", "Text Color"],
                ["accentColor", "Accent / Tint"],
              ] as Array<[keyof AppearanceConfig, string]>
            ).map(([key, label]) => (
              <div key={key} className="rk-field">
                <label className="rk-label">{label}</label>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <input
                    type="color"
                    value={String(appearance[key])}
                    onChange={(e) =>
                      setAppearance({ ...appearance, [key]: e.target.value })
                    }
                    style={{
                      width: 40,
                      height: 36,
                      padding: 2,
                      borderRadius: 8,
                      border: "1px solid var(--rk-border-strong)",
                      cursor: "pointer",
                    }}
                  />
                  <input
                    className="rk-input"
                    value={String(appearance[key])}
                    onChange={(e) =>
                      setAppearance({ ...appearance, [key]: e.target.value })
                    }
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="rk-grid-3">
            <div className="rk-field">
              <label className="rk-label">Button Style</label>
              <select
                className="rk-select"
                value={appearance.buttonStyle}
                onChange={(e) =>
                  setAppearance({
                    ...appearance,
                    buttonStyle: e.target.value as AppearanceConfig["buttonStyle"],
                  })
                }
              >
                <option value="pill">Pill</option>
                <option value="rounded">Rounded</option>
                <option value="sharp">Sharp</option>
              </select>
            </div>
            <div className="rk-field">
              <label className="rk-label">Layout Style</label>
              <select
                className="rk-select"
                value={appearance.layoutStyle}
                onChange={(e) =>
                  setAppearance({
                    ...appearance,
                    layoutStyle: e.target.value as AppearanceConfig["layoutStyle"],
                  })
                }
              >
                <option value="editorial">Editorial</option>
                <option value="split">Split Panel</option>
                <option value="card-grid">Card Grid</option>
                <option value="minimal">Minimal</option>
              </select>
            </div>
            <div className="rk-field">
              <label className="rk-label">Animation Preset</label>
              <select
                className="rk-select"
                value={appearance.animationPreset}
                onChange={(e) =>
                  setAppearance({
                    ...appearance,
                    animationPreset: e.target.value as AppearanceConfig["animationPreset"],
                  })
                }
              >
                <option value="gentle">Gentle</option>
                <option value="crisp">Crisp</option>
                <option value="luxe">Luxe</option>
                <option value="none">Reduced / None</option>
              </select>
            </div>
          </div>

          <div className="rk-field">
            <label className="rk-label">Card Corner Radius ({appearance.borderRadius}px)</label>
            <input
              type="range"
              min={4}
              max={28}
              value={appearance.borderRadius}
              onChange={(e) =>
                setAppearance({ ...appearance, borderRadius: Number(e.target.value) })
              }
              style={{ width: "100%", accentColor: appearance.primaryColor }}
            />
          </div>

          <div style={{ display: "flex", gap: 18, fontSize: 13 }}>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <input
                type="checkbox"
                checked={appearance.showBadges}
                onChange={(e) =>
                  setAppearance({ ...appearance, showBadges: e.target.checked })
                }
              />
              Show Match Badges
            </label>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <input
                type="checkbox"
                checked={appearance.showRoutineTimeline}
                onChange={(e) =>
                  setAppearance({ ...appearance, showRoutineTimeline: e.target.checked })
                }
              />
              Show AM/PM Timeline
            </label>
          </div>
        </div>

        {/* Real-Time Storefront Preview */}
        <div
          style={{
            borderRadius: appearance.borderRadius,
            background: appearance.backgroundColor,
            color: appearance.textColor,
            border: `1px solid ${appearance.accentColor}`,
            padding: 26,
            boxShadow: "var(--rk-shadow-md)",
            position: "sticky",
            top: 20,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <span className="rk-badge" style={{ background: appearance.accentColor, color: appearance.primaryColor }}>
              <Sparkles size={12} /> Real-Time Preview
            </span>
            <span style={{ fontSize: 11.5, color: appearance.mutedTextColor }}>
              {appearance.layoutStyle} · {appearance.animationPreset}
            </span>
          </div>

          <h3
            style={{
              margin: "0 0 6px",
              fontSize: 24,
              fontFamily: appearance.headingFontFamily,
              fontWeight: 500,
            }}
          >
            {config.quizIntroTitle}
          </h3>
          <p style={{ margin: "0 0 18px", fontSize: 13.5, color: appearance.mutedTextColor, lineHeight: 1.5 }}>
            {config.quizIntroSubtitle}
          </p>

          <button
            type="button"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "11px 22px",
              borderRadius: btnRadius,
              background: appearance.primaryColor,
              color: "#fff",
              border: "none",
              fontSize: 13.5,
              fontWeight: 600,
              marginBottom: 22,
              cursor: "default",
            }}
          >
            <Sparkles size={14} /> {buttonText}
          </button>

          {/* Mini Step Preview Card */}
          <div
            style={{
              background: appearance.surfaceColor,
              borderRadius: Math.max(6, appearance.borderRadius - 4),
              padding: 16,
              border: `1px solid ${appearance.accentColor}`,
              marginBottom: 12,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: appearance.secondaryColor }}>
                <Sun size={11} style={{ marginRight: 4, verticalAlign: -1 }} />
                Step 01 · Morning Cleanse
              </span>
              {appearance.showBadges && (
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "3px 8px",
                    borderRadius: 999,
                    background: appearance.accentColor,
                    color: appearance.primaryColor,
                  }}
                >
                  96% Match
                </span>
              )}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <strong style={{ fontSize: 14 }}>Cloud Oat Gel Cleanser</strong>
                <div style={{ fontSize: 12, color: appearance.mutedTextColor }}>
                  Fragrance-free · Gentle barrier care
                </div>
              </div>
              <strong style={{ fontSize: 14 }}>$28</strong>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              paddingTop: 12,
              borderTop: `1px solid ${appearance.accentColor}`,
            }}
          >
            <span style={{ fontSize: 12.5, color: appearance.mutedTextColor }}>
              Complete AM Bundle
            </span>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: btnRadius,
                background: appearance.primaryColor,
                color: "#fff",
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              <ShoppingBag size={13} /> Add Routine · $120
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
