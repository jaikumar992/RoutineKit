import { useState } from "react";
import { useFetcher, useLoaderData } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { Database, Save, ShieldCheck } from "lucide-react";
import { authenticate } from "../shopify.server";
import {
  getShopConfig,
  hasDatabaseConfigured,
  updateShopConfig,
} from "../lib/db-service.server";
import { AdminHeader } from "../components/admin/AdminHeader";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const config = await getShopConfig(session.shop);
  return {
    config,
    dbConnected: hasDatabaseConfigured(),
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const formData = await request.formData();

  await updateShopConfig(session.shop, {
    storeName: String(formData.get("storeName") || "My Store"),
    currency: String(formData.get("currency") || "USD"),
    buttonText: String(formData.get("buttonText") || "Find My Routine"),
    contactEmail: String(formData.get("contactEmail") || ""),
    quizIntroTitle: String(formData.get("quizIntroTitle") || ""),
    quizIntroSubtitle: String(formData.get("quizIntroSubtitle") || ""),
    allowProductSwap: formData.get("allowProductSwap") === "on",
    allowSaveShare: formData.get("allowSaveShare") === "on",
    showMorningEvening: formData.get("showMorningEvening") === "on",
    autoExcludeOutOfStock: formData.get("autoExcludeOutOfStock") === "on",
    budgetFlexibilityPct: Number(formData.get("budgetFlexibilityPct") || 15),
    maxStepsPerRoutine: Number(formData.get("maxStepsPerRoutine") || 6),
  });

  return { ok: true, message: "Settings saved." };
};

export default function SettingsPage() {
  const { config, dbConnected } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const [maxSteps, setMaxSteps] = useState(config.maxStepsPerRoutine);
  const [budgetFlex, setBudgetFlex] = useState(config.budgetFlexibilityPct);

  return (
    <div className="rk-admin-page">
      <AdminHeader
        title="Settings"
        subtitle="Manage store defaults, recommendation engine rules, and database status."
        isDemoMode={!dbConnected}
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
        <fetcher.Form method="post" className="rk-card">
          <h2 className="rk-card-title" style={{ marginBottom: 14 }}>
            Storefront & Engine Defaults
          </h2>

          <div className="rk-grid-2">
            <div className="rk-field">
              <label className="rk-label">Store Display Name</label>
              <input className="rk-input" name="storeName" defaultValue={config.storeName} />
            </div>
            <div className="rk-field">
              <label className="rk-label">Currency</label>
              <select className="rk-select" name="currency" defaultValue={config.currency}>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="CAD">CAD ($)</option>
                <option value="INR">INR (₹)</option>
              </select>
            </div>
          </div>

          <div className="rk-grid-2">
            <div className="rk-field">
              <label className="rk-label">Button Label</label>
              <input className="rk-input" name="buttonText" defaultValue={config.buttonText} />
            </div>
            <div className="rk-field">
              <label className="rk-label">Contact Email</label>
              <input className="rk-input" type="email" name="contactEmail" defaultValue={config.contactEmail} />
            </div>
          </div>

          <div className="rk-field">
            <label className="rk-label">Quiz Intro Title</label>
            <input className="rk-input" name="quizIntroTitle" defaultValue={config.quizIntroTitle} />
          </div>

          <div className="rk-field">
            <label className="rk-label">Quiz Intro Subtitle</label>
            <textarea className="rk-textarea" rows={2} name="quizIntroSubtitle" defaultValue={config.quizIntroSubtitle} />
          </div>

          <div className="rk-grid-2">
            <div className="rk-field">
              <label className="rk-label">Max Steps Per Routine ({maxSteps})</label>
              <input
                type="range"
                name="maxStepsPerRoutine"
                min={2}
                max={8}
                value={maxSteps}
                onChange={(e) => setMaxSteps(Number(e.target.value))}
                style={{ width: "100%", accentColor: "#1B3B2B" }}
              />
            </div>
            <div className="rk-field">
              <label className="rk-label">Budget Flexibility (+{budgetFlex}%)</label>
              <input
                type="range"
                name="budgetFlexibilityPct"
                min={0}
                max={40}
                step={5}
                value={budgetFlex}
                onChange={(e) => setBudgetFlex(Number(e.target.value))}
                style={{ width: "100%", accentColor: "#1B3B2B" }}
              />
            </div>
          </div>

          <div style={{ display: "grid", gap: 10, marginBottom: 20, fontSize: 13.5 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input type="checkbox" name="allowProductSwap" defaultChecked={config.allowProductSwap} />
              Allow shoppers to swap recommended products
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input type="checkbox" name="allowSaveShare" defaultChecked={config.allowSaveShare} />
              Enable save & share routine links
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input type="checkbox" name="showMorningEvening" defaultChecked={config.showMorningEvening} />
              Split recommendations into Morning (AM) and Evening (PM)
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input type="checkbox" name="autoExcludeOutOfStock" defaultChecked={config.autoExcludeOutOfStock} />
              Automatically exclude out-of-stock Shopify variants
            </label>
          </div>

          <button type="submit" className="rk-btn rk-btn-primary">
            <Save size={15} /> Save Settings
          </button>
        </fetcher.Form>

        <div style={{ display: "grid", gap: 14 }}>
          <div className="rk-card">
            <div className="rk-card-header">
              <h2 className="rk-card-title">Database & Deployment</h2>
              <Database size={16} color="var(--rk-forest)" />
            </div>
            <p style={{ fontSize: 13, color: "var(--rk-ink-muted)", marginTop: 0, lineHeight: 1.55 }}>
              Status:{" "}
              <strong style={{ color: dbConnected ? "#1e6338" : "var(--rk-warning)" }}>
                {dbConnected ? "Connected to PostgreSQL" : "Demo Data Mode (No DATABASE_URL yet)"}
              </strong>
            </p>
            <p style={{ fontSize: 12.5, color: "var(--rk-ink-muted)", marginBottom: 0, lineHeight: 1.55 }}>
              To connect Neon PostgreSQL, copy <code>.env.example</code> to <code>.env</code>,
              add your pooled <code>DATABASE_URL</code> and <code>DIRECT_URL</code>, then run{" "}
              <code>npx prisma db push</code>.
            </p>
          </div>

          <div className="rk-card">
            <div className="rk-card-header">
              <h2 className="rk-card-title">Shop Isolation & Security</h2>
              <ShieldCheck size={16} color="var(--rk-forest)" />
            </div>
            <p style={{ fontSize: 12.5, color: "var(--rk-ink-muted)", margin: 0, lineHeight: 1.55 }}>
              Active shop: <strong>{config.shop}</strong>
              <br />
              Every Prisma query and API action is scoped to your authenticated Shopify shop domain.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
