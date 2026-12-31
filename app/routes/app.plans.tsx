import { useFetcher, useLoaderData } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { Check, Crown, ShieldCheck } from "lucide-react";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import {
  getShopBillingStatus,
  isBillingTestMode,
} from "../lib/billing.server";
import {
  BASIC_PLAN_NAME,
  PLANS,
  PLAN_ORDER,
  PRO_PLAN_NAME,
  type PlanId,
} from "../lib/plans";
import adminCss from "../styles/admin.css?url";

export const links = () => [{ rel: "stylesheet", href: adminCss }];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session, billing } = await authenticate.admin(request);
  const billingStatus = await getShopBillingStatus(billing);

  return {
    shop: session.shop,
    currentPlanId: billingStatus.planId,
    activeSubscription: billingStatus.activeSubscription,
    billingError: billingStatus.billingError,
    isTestMode: isBillingTestMode(),
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { billing, session } = await authenticate.admin(request);
  const formData = await request.formData();
  const targetPlan = String(formData.get("planId") || "") as PlanId;
  const appUrl = (process.env.SHOPIFY_APP_URL || "https://routinekit-inky.vercel.app").replace(/\/+$/, "");
  const returnUrl = `${appUrl}/app/plans?shop=${encodeURIComponent(session.shop)}`;
  const isTest = isBillingTestMode();

  try {
    if (targetPlan === "basic") {
      // Redirects to Shopify's official subscription approval screen
      await billing.request({
        plan: BASIC_PLAN_NAME,
        isTest,
        returnUrl,
      });
      return { ok: true };
    }

    if (targetPlan === "pro") {
      await billing.request({
        plan: PRO_PLAN_NAME,
        isTest,
        returnUrl,
      });
      return { ok: true };
    }

    if (targetPlan === "free") {
      const current = await getShopBillingStatus(billing);
      if (current.activeSubscription) {
        await billing.cancel({
          subscriptionId: current.activeSubscription.id,
          isTest,
          prorate: true,
        });
        return {
          ok: true,
          message: "Your paid subscription has been canceled and your store is now on the Free plan.",
        };
      }
      return { ok: true, message: "Your store is already on the Free plan." };
    }

    return { ok: false, error: "Unsupported plan selection." };
  } catch (err) {
    // Re-throw Shopify billing redirect responses so App Bridge redirects cleanly
    if (err instanceof Response) {
      throw err;
    }
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Could not start Shopify billing request. Please try again.",
    };
  }
};

export default function PlansPage() {
  const {
    currentPlanId,
    activeSubscription,
    billingError,
    isTestMode,
  } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();

  return (
    <div className="rk-adm-wrap">
      <div className="rk-adm-hero">
        <div>
          <h1 className="rk-adm-title">Plans &amp; Billing</h1>
          <p className="rk-adm-sub">
            Simple monthly pricing billed securely through Shopify. Upgrade or downgrade anytime.
          </p>
        </div>
        <span className="rk-badge rk-badge-sage">
          <ShieldCheck size={13} /> Secured by Shopify Billing
        </span>
      </div>

      {isTestMode && (
        <div className="rk-adm-notice is-warn">
          <span>
            Development billing mode is active — Shopify will show a test charge approval screen. No real card is charged.
          </span>
        </div>
      )}

      {billingError && (
        <div className="rk-adm-notice is-warn">
          <span>Unable to reach Shopify Billing API right now: {billingError}</span>
        </div>
      )}

      {fetcher.data?.message && (
        <div className="rk-adm-notice is-success">
          <span>{fetcher.data.message}</span>
        </div>
      )}

      {fetcher.data?.error && (
        <div className="rk-adm-notice is-error">
          <span>{fetcher.data.error}</span>
        </div>
      )}

      <div className="rk-plans-grid">
        {PLAN_ORDER.map((id) => {
          const plan = PLANS[id];
          const isCurrent = currentPlanId === id;
          const isPopular = id === "basic";

          return (
            <div
              key={plan.id}
              className={`rk-plan-card ${isPopular ? "is-popular" : ""} ${
                isCurrent ? "is-current" : ""
              }`}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ margin: 0, fontSize: 20, color: "var(--rk-forest)" }}>
                  {plan.name}
                </h2>
                {isCurrent ? (
                  <span className="rk-badge rk-badge-published">Current Plan</span>
                ) : isPopular ? (
                  <span className="rk-badge rk-badge-sage">
                    <Crown size={11} /> Popular
                  </span>
                ) : null}
              </div>

              <div className="rk-plan-price">
                ${plan.priceMonthly}
                <span>{plan.priceMonthly === 0 ? " forever" : " / month"}</span>
              </div>

              <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.5, color: "var(--rk-ink-muted)" }}>
                {plan.description}
              </p>

              <ul className="rk-plan-list">
                {plan.features.map((feat) => (
                  <li key={feat}>
                    <Check size={16} color="#1B3B2B" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <div style={{ marginTop: "auto", paddingTop: 12 }}>
                {isCurrent ? (
                  <button type="button" className="rk-btn rk-btn-secondary" style={{ width: "100%" }} disabled>
                    Active Plan
                  </button>
                ) : (
                  <fetcher.Form method="post">
                    <input type="hidden" name="planId" value={plan.id} />
                    <button
                      type="submit"
                      className={`rk-btn ${id === "free" ? "rk-btn-secondary" : "rk-btn-primary"}`}
                      style={{ width: "100%" }}
                      disabled={fetcher.state === "submitting"}
                    >
                      {fetcher.state === "submitting"
                        ? "Redirecting to Shopify..."
                        : id === "free"
                          ? "Downgrade to Free"
                          : `Upgrade to ${plan.name}`}
                    </button>
                  </fetcher.Form>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {activeSubscription && (
        <div className="rk-card" style={{ marginTop: 18, fontSize: 13, color: "var(--rk-ink-muted)" }}>
          Active Shopify Subscription: <strong>{activeSubscription.name}</strong> · Status:{" "}
          <strong>{activeSubscription.status}</strong>
          {activeSubscription.test ? " (Test Charge)" : ""}
        </div>
      )}
    </div>
  );
}

export const headers = (headersArgs: Parameters<typeof boundary.headers>[0]) =>
  boundary.headers(headersArgs);
