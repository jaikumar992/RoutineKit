import { useState } from "react";
import { useFetcher, useLoaderData } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { Check, Copy, Download, Trash2 } from "lucide-react";
import { authenticate } from "../shopify.server";
import {
  deleteSavedRoutine,
  hasDatabaseConfigured,
  listSavedRoutines,
} from "../lib/db-service.server";
import { CATEGORY_LABELS, formatMoney } from "../data/demo-data";
import { AdminHeader } from "../components/admin/AdminHeader";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const saved = await listSavedRoutines(session.shop);
  return { saved, isDemoMode: !hasDatabaseConfigured() };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const formData = await request.formData();
  const id = String(formData.get("id") || "");
  if (id) {
    await deleteSavedRoutine(session.shop, id);
  }
  return { ok: true };
};

export default function SavedRoutinesPage() {
  const { saved, isDemoMode } = useLoaderData<typeof loader>();
  const fetcher = useFetcher();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const exportCsv = () => {
    const header = "Customer,Email,Routine Title,Category,Budget,Total,Added To Cart,Share Token\n";
    const rows = saved
      .map((r) =>
        [
          r.customerName || "Guest",
          r.customerEmail || "",
          `"${r.routineTitle.replace(/"/g, '""')}"`,
          r.category,
          r.budgetTier,
          (r.totalPriceCents / 100).toFixed(2),
          r.addedToCart ? "Yes" : "No",
          r.shareToken,
        ].join(","),
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "routinekit-saved-routines.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyToken = (token: string, id: string) => {
    navigator.clipboard?.writeText(`${window.location.origin}/api/storefront/routines?token=${token}`);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="rk-admin-page">
      <AdminHeader
        title="Saved Routines"
        subtitle="Customer-generated routines saved and shared from your storefront widget."
        isDemoMode={isDemoMode}
        actions={
          <button type="button" className="rk-btn rk-btn-secondary" onClick={exportCsv}>
            <Download size={15} /> Export CSV
          </button>
        }
      />

      <div className="rk-card">
        <div className="rk-table-wrap">
          <table className="rk-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Routine</th>
                <th>Category</th>
                <th>Budget</th>
                <th>Value</th>
                <th>Cart Status</th>
                <th>Share Link</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {saved.map((r) => (
                <tr key={r.id}>
                  <td>
                    <strong>{r.customerName || "Guest Shopper"}</strong>
                    <div style={{ fontSize: 11.5, color: "var(--rk-ink-muted)" }}>
                      {r.customerEmail || "No email provided"}
                    </div>
                  </td>
                  <td>{r.routineTitle}</td>
                  <td>{CATEGORY_LABELS[r.category] ?? r.category}</td>
                  <td style={{ textTransform: "capitalize" }}>{r.budgetTier}</td>
                  <td><strong>{formatMoney(r.totalPriceCents, r.currency)}</strong></td>
                  <td>
                    <span className={`rk-badge ${r.addedToCart ? "rk-badge-published" : "rk-badge-draft"}`}>
                      {r.addedToCart ? "Added to Cart" : "Saved Only"}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="rk-btn rk-btn-ghost rk-btn-sm"
                      onClick={() => copyToken(r.shareToken, r.id)}
                    >
                      {copiedId === r.id ? <Check size={13} /> : <Copy size={13} />}
                      {copiedId === r.id ? "Copied" : r.shareToken}
                    </button>
                  </td>
                  <td>
                    <fetcher.Form method="post">
                      <input type="hidden" name="id" value={r.id} />
                      <button type="submit" className="rk-btn rk-btn-ghost rk-btn-sm" aria-label="Delete saved routine">
                        <Trash2 size={14} />
                      </button>
                    </fetcher.Form>
                  </td>
                </tr>
              ))}
              {saved.length === 0 && (
                <tr>
                  <td colSpan={8} className="rk-empty">
                    No customer routines saved yet.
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
