import "@shopify/shopify-app-react-router/adapters/node";
import {
  ApiVersion,
  AppDistribution,
  BillingInterval,
  shopifyApp,
} from "@shopify/shopify-app-react-router/server";
import { PrismaSessionStorage } from "@shopify/shopify-app-session-storage-prisma";
import prisma from "./db.server";
import { BASIC_PLAN_NAME, PRO_PLAN_NAME } from "./lib/plans";

function resolveAppUrl() {
  const raw =
    process.env.SHOPIFY_APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "https://routinekit-inky.vercel.app";

  return raw.trim().replace(/\/+$/, "");
}

function resolveScopes() {
  const raw =
    process.env.SCOPES ||
    "write_products,write_metaobjects,write_metaobject_definitions";
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

const sessionStorageImpl = new PrismaSessionStorage(prisma, {
  connectionRetries: 3,
  connectionRetryIntervalMs: 1000,
});
// Prevent unhandledRejection process crashes on Vercel serverless cold starts
// while Neon computes wake up; auth & session methods still query Neon directly.
sessionStorageImpl.ready.catch((err) => {
  console.error(
    "[RoutineKit] PrismaSessionStorage initial readiness check failed:",
    err?.message || err,
  );
});

const shopify = shopifyApp({
  apiKey: process.env.SHOPIFY_API_KEY || "",
  apiSecretKey: process.env.SHOPIFY_API_SECRET || "",
  apiVersion: ApiVersion.July26,
  scopes: resolveScopes(),
  appUrl: resolveAppUrl(),
  authPathPrefix: "/auth",
  sessionStorage: sessionStorageImpl,
  distribution: AppDistribution.AppStore,
  billing: {
    [BASIC_PLAN_NAME]: {
      lineItems: [
        {
          amount: 9.99,
          currencyCode: "USD",
          interval: BillingInterval.Every30Days,
        },
      ],
    },
    [PRO_PLAN_NAME]: {
      lineItems: [
        {
          amount: 19.99,
          currencyCode: "USD",
          interval: BillingInterval.Every30Days,
        },
      ],
    },
  },
  future: {
    expiringOfflineAccessTokens: true,
  },
  ...(process.env.SHOP_CUSTOM_DOMAIN
    ? { customShopDomains: [process.env.SHOP_CUSTOM_DOMAIN] }
    : {}),
});

export default shopify;
export const apiVersion = ApiVersion.July26;
export const addDocumentResponseHeaders = shopify.addDocumentResponseHeaders;
export const authenticate = shopify.authenticate;
export const unauthenticated = shopify.unauthenticated;
export const login = shopify.login;
export const registerWebhooks = shopify.registerWebhooks;
export const sessionStorage = shopify.sessionStorage;
