import { Link, useFetcher, useLoaderData } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import {
  BarChart3,
  Copy,
  Crown,
  ExternalLink,
  Layers,
  Lock,
  Pencil,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import {
  deleteRoutine,
  duplicateRoutine,
  getAnalyticsOverview,
  listProductMappings,
  listRoutines,
  updateRoutine,
} from "../lib/db-service.server";
import { getShopBillingStatus } from "../lib/billing.server";
import { buildThemeEditorDeepLink, formatLimit } from "../lib/plans";
import { getCategoryPreset } from "../data/category-presets";
import { formatMoney } from "../data/demo-data";
import adminCss from "../styles/admin.css?url";

export const links = () => [{ rel: "stylesheet", href: adminCss }];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session, billing } = await authenticate.admin(request);
  const shop = session.shop;

  const [routines, products, analytics, billingStatus] = await Promise.all([
    listRoutines(shop),
    listProductMappings(shop),
    getAnalyticsOverview(shop),
    getShopBillingStatus(billing, shop),
  ]);

  return {
    shop,
    routines,
    mappedProductsCount: products.length,
    analytics,
    planId: billingStatus.planId,
    planName: billingStatus.plan.name,
    isDemoPlanActive: billingStatus.isDemoPlanActive,
    themeEditorUrl: buildThemeEditorDeepLink(shop, process.env.SHOPIFY_API_KEY),
    limits: {
      maxRoutines: Number.isFinite(billingStatus.plan.maxRoutines)
        ? billingStatus.plan.maxRoutines
        : null,
      maxStorefrontInstances: Number.isFinite(billingStatus.plan.maxStorefrontInstances)
        ? billingStatus.plan.maxStorefrontInstances
        : null,
      maxProducts: Number.isFinite(billingStatus.plan.maxProducts)
        ? billingStatus.plan.maxProducts
        : null,
      showAnalytics: billingStatus.plan.showAnalytics,
    },
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session, billing } = await authenticate.admin(request);
  const shop = session.shop;
  const formData = await request.formData();
  const intent = String(formData.get("intent") || "");
  const routineId = String(formData.get("routineId") || "");

  if (intent === "delete" && routineId) {
    await deleteRoutine(shop, routineId);
    return { ok: true, message: "Routine deleted." };
  }

  if (intent === "duplicate" && routineId) {
    const [billingStatus, existing] = await Promise.all([
      getShopBillingStatus(billing, shop),
      listRoutines(shop),
    ]);
    if (existing.length >= billingStatus.plan.maxRoutines) {
      return {
        ok: false,
        message: `Your ${billingStatus.plan.name} plan allows up to ${billingStatus.plan.maxRoutines} routine${billingStatus.plan.maxRoutines === 1 ? "" : "s"}. Upgrade to duplicate.`,
      };
    }
    const copy = await duplicateRoutine(shop, routineId);
    return {
      ok: Boolean(copy),
      message: copy ? `Duplicated as "${copy.title}".` : "Could not duplicate routine.",
    };
  }

  if (intent === "toggle-status" && routineId) {
    const nextStatus = String(formData.get("nextStatus") || "draft");
    await updateRoutine(shop, routineId, {
      status: nextStatus === "published" ? "published" : "draft",
    });
    return {
      ok: true,
      message:
        nextStatus === "published"
          ? "Routine published to your storefront."
          : "Routine moved to draft.",
    };
  }

  return { ok: false, message: "Invalid action." };
};

export default function DashboardPage() {
  const {
    routines,
    mappedProductsCount,
    analytics,
    planId,
    planName,
    isDemoPlanActive,
    themeEditorUrl,
    limits,
  } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();

  const routineLimitReached =
    limits.maxRoutines !== null && routines.length >= limits.maxRoutines;
  const publishedCount = routines.filter((r) => r.status === "published").length;

  return (
    <div className="rk-adm-wrap">
      <div className="rk-adm-hero">
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h1 className="rk-adm-title">Dashboard</h1>
            <Link to="/app/plans" className="rk-badge rk-badge-sage" style={{ textDecoration: "none" }}>
              <Crown size={12} /> {planName} Plan{isDemoPlanActive ? " (Demo)" : ""}
            </Link>
          </div>
          <p className="rk-adm-sub">
            Manage multiple independent routines and add them straight to your Shopify storefront.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <a
            href={themeEditorUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rk-btn rk-btn-secondary"
          >
            <ExternalLink size={14} /> Add to Storefront
          </a>
          {routineLimitReached ? (
            <Link to="/app/plans" className="rk-btn rk-btn-primary">
              <Crown size={15} /> Upgrade Plan
            </Link>
          ) : (
            <Link to="/app/routines" className="rk-btn rk-btn-primary">
              <Plus size={15} /> Create Routine
            </Link>
          )}
        </div>
      </div>

      {fetcher.data?.message && (
        <div className={`rk-adm-notice ${fetcher.data.ok ? "is-success" : "is-error"}`}>
          <span>{fetcher.data.message}</span>
        </div>
      )}

      {/* Real Stats Row */}
      <div className="rk-kpi-grid">
        <div className="rk-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--rk-ink-muted)" }}>
              Active Routines
            </span>
            <Layers size={16} color="var(--rk-forest)" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 750, color: "var(--rk-forest)" }}>
            {routines.length}
            <span style={{ fontSize: 14, fontWeight: 500, color: "var(--rk-ink-muted)", marginLeft: 4 }}>
              / {limits.maxRoutines === null ? "∞" : formatLimit(limits.maxRoutines)}
            </span>
          </div>
          <div style={{ fontSize: 12, color: "var(--rk-ink-muted)", marginTop: 4 }}>
            {publishedCount} published · {limits.maxStorefrontInstances === null ? "∞" : limits.maxStorefrontInstances} storefront block{limits.maxStorefrontInstances === 1 ? "" : "s"}
          </div>
        </div>

        <div className="rk-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--rk-ink-muted)" }}>
              Mapped Products
            </span>
            <ShoppingBag size={16} color="var(--rk-forest)" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 750, color: "var(--rk-forest)" }}>
            {mappedProductsCount}
          </div>
          <div style={{ fontSize: 12, color: "var(--rk-ink-muted)", marginTop: 4 }}>
            Max {limits.maxProducts === null ? "∞" : limits.maxProducts} per routine
          </div>
        </div>

        <div className="rk-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--rk-ink-muted)" }}>
              Quiz Completions
            </span>
            <Sparkles size={16} color="var(--rk-forest)" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 750, color: "var(--rk-forest)" }}>
            {analytics.kpis.quizCompletions.toLocaleString()}
          </div>
          <div style={{ fontSize: 12, color: "var(--rk-ink-muted)", marginTop: 4 }}>
            {analytics.kpis.savedRoutines} saved routines
          </div>
        </div>

        <div className="rk-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--rk-ink-muted)" }}>
              Add-to-Cart Rate
            </span>
            <BarChart3 size={16} color="var(--rk-forest)" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 750, color: "var(--rk-forest)" }}>
            {analytics.kpis.addToCartRate}%
          </div>
          <div style={{ fontSize: 12, color: "var(--rk-ink-muted)", marginTop: 4 }}>
            {formatMoney(analytics.kpis.attributedRevenueCents)} attributed
          </div>
        </div>
      </div>

      {/* Routines Grid */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--rk-forest)" }}>
            Your Routines
          </h2>
          {routines.length > 0 && !routineLimitReached && (
            <Link to="/app/routines" className="rk-btn rk-btn-secondary rk-btn-sm">
              <Plus size={14} /> New Routine
            </Link>
          )}
        </div>

        {routines.length === 0 ? (
          <div className="rk-empty-hero">
            <div className="rk-empty-icon">
              <Sparkles size={24} />
            </div>
            <h3 style={{ margin: 0, fontSize: 20, color: "var(--rk-forest)" }}>
              Create your first automatic routine
            </h3>
            <p style={{ margin: 0, maxWidth: 460, fontSize: 14, color: "var(--rk-ink-muted)", lineHeight: 1.55 }}>
              Choose a category, answer quick dropdown questions, select real Shopify
              products, and publish — then click <strong>Add to Storefront</strong>.
            </p>
            <div style={{ display: "flex", gap: 10, marginTop: 8, flexWrap: "wrap", justifyContent: "center" }}>
              <Link to="/app/routines" className="rk-btn rk-btn-primary">
                <Plus size={15} /> Create Routine
              </Link>
              <Link to="/app/templates" className="rk-btn rk-btn-secondary">
                Browse Templates
              </Link>
            </div>
          </div>
        ) : (
          <div className="rk-rt-grid">
            {routines.map((rt) => {
              const preset = getCategoryPreset(rt.category);
              return (
                <div key={rt.id} className="rk-rt-card">
                  <div className="rk-rt-banner">
                    <img src={preset.image} alt={preset.label} />
                    <span
                      className={`rk-badge rk-rt-banner-badge ${
                        rt.status === "published" ? "rk-badge-published" : "rk-badge-draft"
                      }`}
                    >
                      {rt.status === "published" ? "Live" : "Draft"}
                    </span>
                  </div>
                  <div className="rk-rt-body">
                    <div>
                      <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", color: "var(--rk-sage)", marginBottom: 2 }}>
                        {preset.label}
                      </div>
                      <h3 style={{ margin: 0, fontSize: 16.5, color: "var(--rk-forest)" }}>
                        {rt.title}
                      </h3>
                      <div style={{ fontSize: 11.5, color: "var(--rk-ink-muted)", marginTop: 4, fontFamily: "monospace" }}>
                        ID: {rt.slug}
                      </div>
                    </div>
                    <div className="rk-rt-meta">
                      <span>{rt.steps.length} products</span>
                      <span>Updated {new Date(rt.updatedAt).toLocaleDateString()}</span>
                    </div>
                    <div className="rk-rt-actions" style={{ flexWrap: "wrap" }}>
                      <Link
                        to={`/app/routines?id=${rt.id}`}
                        className="rk-btn rk-btn-secondary rk-btn-sm"
                        style={{ flex: 1 }}
                      >
                        <Pencil size={13} /> Edit
                      </Link>
                      <fetcher.Form method="post">
                        <input type="hidden" name="intent" value="duplicate" />
                        <input type="hidden" name="routineId" value={rt.id} />
                        <button
                          type="submit"
                          className="rk-btn rk-btn-ghost rk-btn-sm"
                          title="Duplicate routine"
                          disabled={routineLimitReached}
                        >
                          <Copy size={13} />
                        </button>
                      </fetcher.Form>
                      <fetcher.Form method="post">
                        <input type="hidden" name="intent" value="toggle-status" />
                        <input type="hidden" name="routineId" value={rt.id} />
                        <input
                          type="hidden"
                          name="nextStatus"
                          value={rt.status === "published" ? "draft" : "published"}
                        />
                        <button type="submit" className="rk-btn rk-btn-ghost rk-btn-sm">
                          {rt.status === "published" ? "Unpublish" : "Publish"}
                        </button>
                      </fetcher.Form>
                      <fetcher.Form
                        method="post"
                        onSubmit={(e) => {
                          if (!window.confirm(`Delete "${rt.title}"?`)) {
                            e.preventDefault();
                          }
                        }}
                      >
                        <input type="hidden" name="intent" value="delete" />
                        <input type="hidden" name="routineId" value={rt.id} />
                        <button
                          type="submit"
                          className="rk-btn rk-btn-danger rk-btn-sm"
                          aria-label={`Delete ${rt.title}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </fetcher.Form>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Pro Analytics Section */}
      {limits.showAnalytics ? (
        <div className="rk-card">
          <div className="rk-card-header">
            <h2 className="rk-card-title">14-Day Quiz &amp; Cart Activity</h2>
            <span className="rk-badge rk-badge-sage">Pro Analytics</span>
          </div>
          {analytics.timeseries.every((p) => p.completions === 0 && p.cartAdds === 0) ? (
            <div className="rk-empty">
              No storefront quiz activity yet. Publish a routine and click{" "}
              <strong>Add to Storefront</strong> to place it on any Shopify theme page.
            </div>
          ) : (
            <div style={{ width: "100%", height: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.timeseries}>
                  <defs>
                    <linearGradient id="rkForest" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1B3B2B" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#1B3B2B" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE6" />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#56685D" }} />
                  <YAxis tick={{ fontSize: 12, fill: "#56685D" }} allowDecimals={false} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="completions"
                    name="Quiz Completions"
                    stroke="#1B3B2B"
                    strokeWidth={2}
                    fill="url(#rkForest)"
                  />
                  <Area
                    type="monotone"
                    dataKey="cartAdds"
                    name="Cart Adds"
                    stroke="#7A9B7E"
                    strokeWidth={2}
                    fill="transparent"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      ) : (
        <div
          className="rk-card"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 14,
            background: "linear-gradient(135deg, #f5faf5, #ffffff)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div className="rk-empty-icon" style={{ width: 42, height: 42, borderRadius: 12 }}>
              <Lock size={18} />
            </div>
            <div>
              <strong style={{ color: "var(--rk-forest)", fontSize: 14.5 }}>
                Detailed Funnel &amp; Revenue Analytics
              </strong>
              <div style={{ fontSize: 12.5, color: "var(--rk-ink-muted)" }}>
                Available on Pro ({planId === "free" ? "currently Free" : "currently Basic"}).
              </div>
            </div>
          </div>
          <Link to="/app/plans" className="rk-btn rk-btn-secondary rk-btn-sm">
            View Plans
          </Link>
        </div>
      )}
    </div>
  );
}

export const headers = (headersArgs: Parameters<typeof boundary.headers>[0]) =>
  boundary.headers(headersArgs);
