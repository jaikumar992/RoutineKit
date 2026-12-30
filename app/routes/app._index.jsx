import { Link, useLoaderData } from "react-router";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowUpRight,
  BookmarkCheck,
  Layers,
  Palette,
  ShoppingBag,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import {
  getAnalyticsOverview,
  getShopConfig,
  listRoutines,
} from "../lib/db-service.server";
import { CATEGORY_LABELS, formatMoney } from "../data/demo-data";
import { getTemplateById } from "../data/templates";
import { AdminHeader } from "../components/admin/AdminHeader";

export const loader = async ({ request }) => {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;

  const [analytics, routines, config] = await Promise.all([
    getAnalyticsOverview(shop),
    listRoutines(shop),
    getShopConfig(shop),
  ]);

  return {
    shop,
    analytics,
    routines: routines.slice(0, 5),
    activeTemplate: getTemplateById(config.activeTemplateId),
  };
};

export default function AdminOverview() {
  const { analytics, routines, activeTemplate } = useLoaderData();
  const { kpis, timeseries, categoryBreakdown, topProducts, isDemoMode } = analytics;

  const kpiCards = [
    {
      label: "Attributed Revenue",
      value: formatMoney(kpis.attributedRevenueCents),
      sub: `Avg routine ${formatMoney(kpis.avgRoutineValueCents)}`,
      icon: TrendingUp,
    },
    {
      label: "Quiz Completions",
      value: kpis.quizCompletions.toLocaleString(),
      sub: `${kpis.completionRate}% completion rate`,
      icon: Sparkles,
    },
    {
      label: "Add-to-Cart Rate",
      value: `${kpis.addToCartRate}%`,
      sub: `${kpis.activePublishedRoutines} published routines`,
      icon: ShoppingBag,
    },
    {
      label: "Saved Routines",
      value: kpis.savedRoutines.toLocaleString(),
      sub: `Template: ${activeTemplate.name}`,
      icon: BookmarkCheck,
    },
  ];

  return (
    <div className="rk-admin-page">
      <AdminHeader
        title="RoutineKit Overview"
        subtitle="Monitor routine quiz performance, conversions, and active storefront experiences."
        isDemoMode={isDemoMode}
        actions={
          <>
            <Link to="/app/templates" className="rk-btn rk-btn-secondary">
              <Palette size={15} /> Templates
            </Link>
            <Link to="/app/routines" className="rk-btn rk-btn-primary">
              <Layers size={15} /> Open Routine Builder
            </Link>
          </>
        }
      />

      {/* KPI Row */}
      <div className="rk-kpi-grid">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rk-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--rk-ink-muted)" }}>
                  {card.label}
                </span>
                <span
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    background: "var(--rk-sage-tint)",
                    color: "var(--rk-forest)",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <Icon size={16} />
                </span>
              </div>
              <div style={{ fontSize: 26, fontWeight: 750, letterSpacing: "-0.025em", color: "var(--rk-forest)" }}>
                {card.value}
              </div>
              <div style={{ fontSize: 12, color: "var(--rk-ink-muted)", marginTop: 4 }}>
                {card.sub}
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="rk-grid-asymmetric" style={{ marginBottom: 16 }}>
        <div className="rk-card">
          <div className="rk-card-header">
            <h2 className="rk-card-title">Quiz Funnel & Add-to-Cart Trend</h2>
            <span className="rk-badge rk-badge-sage">Last 14 Days</span>
          </div>
          <div style={{ width: "100%", height: 270 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeseries}>
                <defs>
                  <linearGradient id="rkForestGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1B3B2B" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#1B3B2B" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="rkSageGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7A9B7E" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#7A9B7E" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE6" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#56685D" }} />
                <YAxis tick={{ fontSize: 12, fill: "#56685D" }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="completions"
                  name="Completions"
                  stroke="#1B3B2B"
                  strokeWidth={2.2}
                  fill="url(#rkForestGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="cartAdds"
                  name="Cart Adds"
                  stroke="#7A9B7E"
                  strokeWidth={2.2}
                  fill="url(#rkSageGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rk-card">
          <div className="rk-card-header">
            <h2 className="rk-card-title">Revenue by Vertical</h2>
            <span className="rk-badge rk-badge-sage">6 Categories</span>
          </div>
          <div style={{ width: "100%", height: 270 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryBreakdown} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE6" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#56685D" }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={76}
                  tick={{ fontSize: 12, fill: "#14221B" }}
                />
                <Tooltip formatter={(val) => `$${Number(val).toLocaleString()}`} />
                <Bar dataKey="revenue" name="Revenue ($)" fill="#1B3B2B" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Active Routines + Top Recommended Products */}
      <div className="rk-grid-asymmetric">
        <div className="rk-card">
          <div className="rk-card-header">
            <h2 className="rk-card-title">Active Routines</h2>
            <Link to="/app/routines" className="rk-btn rk-btn-ghost rk-btn-sm">
              Manage all <ArrowUpRight size={14} />
            </Link>
          </div>
          <div className="rk-table-wrap">
            <table className="rk-table">
              <thead>
                <tr>
                  <th>Routine</th>
                  <th>Category</th>
                  <th>Steps</th>
                  <th>Status</th>
                  <th>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {routines.map((rt) => (
                  <tr key={rt.id}>
                    <td>
                      <strong style={{ color: "var(--rk-forest)" }}>{rt.title}</strong>
                    </td>
                    <td>{CATEGORY_LABELS[rt.category] ?? rt.category}</td>
                    <td>{rt.steps.length}</td>
                    <td>
                      <span className={`rk-badge rk-badge-${rt.status}`}>
                        {rt.status}
                      </span>
                    </td>
                    <td>{formatMoney(rt.revenueCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rk-card">
          <div className="rk-card-header">
            <h2 className="rk-card-title">Top Matched Products</h2>
            <Link to="/app/products" className="rk-btn rk-btn-ghost rk-btn-sm">
              Mappings <ArrowUpRight size={14} />
            </Link>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {topProducts.map((p) => (
              <div
                key={p.title}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "10px 12px",
                  borderRadius: 12,
                  background: "#F6F8F6",
                  border: "1px solid var(--rk-border)",
                }}
              >
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600 }}>{p.title}</div>
                  <div style={{ fontSize: 11.5, color: "var(--rk-ink-muted)" }}>
                    {p.category} · {p.selections} selections
                  </div>
                </div>
                <strong style={{ color: "var(--rk-forest)", fontSize: 13.5 }}>
                  ${p.revenue.toLocaleString()}
                </strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export const headers = (headersArgs) => boundary.headers(headersArgs);
