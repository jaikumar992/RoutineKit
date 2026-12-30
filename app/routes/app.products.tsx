import { useMemo, useState } from "react";
import { useFetcher, useLoaderData } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { RefreshCw, Search, Trash2 } from "lucide-react";
import { authenticate } from "../shopify.server";
import {
  deleteProductMapping,
  hasDatabaseConfigured,
  listProductMappings,
  upsertProductMapping,
} from "../lib/db-service.server";
import {
  fetchShopifyProducts,
  toProductMappingInput,
} from "../lib/shopify-products.server";
import { CATEGORY_LABELS, formatMoney } from "../data/demo-data";
import { AdminHeader } from "../components/admin/AdminHeader";
import type {
  BudgetTier,
  ProductMappingDTO,
  RoutineCategory,
  TimeOfDay,
} from "../types/routine";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const products = await listProductMappings(session.shop);
  return {
    products,
    isDemoMode: !hasDatabaseConfigured(),
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shop = session.shop;
  const formData = await request.formData();
  const intent = String(formData.get("intent") || "");

  if (intent === "sync") {
    const { products: fetched, error } = await fetchShopifyProducts(admin, 30);
    if (error) {
      return { ok: false, message: `Shopify GraphQL sync error: ${error}` };
    }
    let count = 0;
    for (const p of fetched) {
      await upsertProductMapping(shop, toProductMappingInput(shop, p));
      count++;
    }
    return {
      ok: true,
      message: `Synced ${count} product${count === 1 ? "" : "s"} from Shopify catalog.`,
    };
  }

  if (intent === "update") {
    const raw = String(formData.get("payload") || "{}");
    const parsed = JSON.parse(raw) as ProductMappingDTO;
    await upsertProductMapping(shop, parsed);
    return { ok: true, message: `Updated mapping for ${parsed.title}.` };
  }

  if (intent === "delete") {
    const id = String(formData.get("id") || "");
    await deleteProductMapping(shop, id);
    return { ok: true, message: "Product mapping removed." };
  }

  return { ok: false, message: "Unknown action" };
};

export default function ProductMappingPage() {
  const { products, isDemoMode } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchesCat = categoryFilter === "all" || p.category === categoryFilter;
      const matchesSearch =
        !search ||
        p.title.toLowerCase().includes(search.toLowerCase()) ||
        p.slotType.toLowerCase().includes(search.toLowerCase()) ||
        p.vendor.toLowerCase().includes(search.toLowerCase());
      return matchesCat && matchesSearch;
    });
  }, [products, search, categoryFilter]);

  const updateField = (p: ProductMappingDTO, patch: Partial<ProductMappingDTO>) => {
    fetcher.submit(
      { intent: "update", payload: JSON.stringify({ ...p, ...patch }) },
      { method: "post" },
    );
  };

  return (
    <div className="rk-admin-page">
      <AdminHeader
        title="Shopify Product Mapping"
        subtitle="Sync live Shopify products and assign recommendation rules, slots, budget tiers, and priorities."
        isDemoMode={isDemoMode}
        actions={
          <fetcher.Form method="post">
            <input type="hidden" name="intent" value="sync" />
            <button type="submit" className="rk-btn rk-btn-primary">
              <RefreshCw size={15} />
              {fetcher.state === "submitting" ? "Syncing..." : "Sync Shopify Products"}
            </button>
          </fetcher.Form>
        }
      />

      {fetcher.data?.message && (
        <div
          className="rk-card"
          style={{
            marginBottom: 14,
            padding: "10px 16px",
            background: fetcher.data.ok ? "var(--rk-sage-tint)" : "var(--rk-danger-bg)",
            color: fetcher.data.ok ? "var(--rk-forest)" : "var(--rk-danger)",
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {fetcher.data.message}
        </div>
      )}

      <div className="rk-card" style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
            <Search
              size={15}
              style={{
                position: "absolute",
                left: 11,
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--rk-ink-muted)",
              }}
            />
            <input
              className="rk-input"
              style={{ paddingLeft: 34 }}
              placeholder="Search products, vendors, or slots..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="rk-tab-bar" style={{ margin: 0 }}>
            <button
              type="button"
              className={`rk-tab ${categoryFilter === "all" ? "active" : ""}`}
              onClick={() => setCategoryFilter("all")}
            >
              All ({products.length})
            </button>
            {(Object.keys(CATEGORY_LABELS) as RoutineCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                className={`rk-tab ${categoryFilter === cat ? "active" : ""}`}
                onClick={() => setCategoryFilter(cat)}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="rk-card">
        <div className="rk-table-wrap">
          <table className="rk-table">
            <thead>
              <tr>
                <th>Product & Variant</th>
                <th>Category</th>
                <th>Slot</th>
                <th>Time</th>
                <th>Budget</th>
                <th>Priority</th>
                <th>Stock</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong style={{ color: "var(--rk-forest)" }}>{p.title}</strong>
                    <div style={{ fontSize: 11.5, color: "var(--rk-ink-muted)" }}>
                      {formatMoney(p.priceCents)} · {p.vendor || "Store"}
                    </div>
                  </td>
                  <td>
                    <select
                      className="rk-select"
                      style={{ minWidth: 120, padding: "6px 8px", fontSize: 12.5 }}
                      value={p.category}
                      onChange={(e) =>
                        updateField(p, { category: e.target.value as RoutineCategory })
                      }
                    >
                      {(Object.keys(CATEGORY_LABELS) as RoutineCategory[]).map((c) => (
                        <option key={c} value={c}>
                          {CATEGORY_LABELS[c]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <span className="rk-badge rk-badge-sage">{p.slotType}</span>
                  </td>
                  <td>
                    <select
                      className="rk-select"
                      style={{ minWidth: 88, padding: "6px 8px", fontSize: 12.5 }}
                      value={p.timeOfDay}
                      onChange={(e) =>
                        updateField(p, { timeOfDay: e.target.value as TimeOfDay })
                      }
                    >
                      <option value="both">AM/PM</option>
                      <option value="am">AM</option>
                      <option value="pm">PM</option>
                    </select>
                  </td>
                  <td>
                    <select
                      className="rk-select"
                      style={{ minWidth: 100, padding: "6px 8px", fontSize: 12.5 }}
                      value={p.budgetTier}
                      onChange={(e) =>
                        updateField(p, {
                          budgetTier: e.target.value as Exclude<BudgetTier, "any">,
                        })
                      }
                    >
                      <option value="essential">Essential</option>
                      <option value="mid">Mid</option>
                      <option value="luxury">Luxury</option>
                    </select>
                  </td>
                  <td>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      className="rk-input"
                      style={{ width: 64, padding: "5px 8px", fontSize: 12.5 }}
                      defaultValue={p.priority}
                      onBlur={(e) =>
                        updateField(p, { priority: Number(e.target.value) || 50 })
                      }
                    />
                  </td>
                  <td>
                    <span
                      className={`rk-badge ${p.available ? "rk-badge-published" : "rk-badge-archived"}`}
                    >
                      {p.available ? "In Stock" : "Out"}
                    </span>
                  </td>
                  <td>
                    <fetcher.Form method="post">
                      <input type="hidden" name="intent" value="delete" />
                      <input type="hidden" name="id" value={p.id} />
                      <button
                        type="submit"
                        className="rk-btn rk-btn-ghost rk-btn-sm"
                        aria-label="Remove product mapping"
                      >
                        <Trash2 size={14} />
                      </button>
                    </fetcher.Form>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="rk-empty">
                    No matching products found. Click <strong>Sync Shopify Products</strong> to import from your store.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
