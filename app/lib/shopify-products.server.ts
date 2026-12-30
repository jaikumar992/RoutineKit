import type { ProductMappingDTO, RoutineCategory } from "../types/routine";

export interface ShopifyFetchedProduct {
  shopifyProductId: string;
  shopifyVariantId: string;
  title: string;
  handle: string;
  vendor: string;
  imageUrl: string | null;
  priceCents: number;
  compareAtCents: number | null;
  available: boolean;
  inventoryQuantity: number | null;
  tags: string[];
  productType: string;
}

const PRODUCTS_QUERY = `#graphql
  query RoutineKitProducts($first: Int!) {
    products(first: $first, sortKey: UPDATED_AT, reverse: true) {
      nodes {
        id
        title
        handle
        vendor
        productType
        tags
        status
        featuredImage {
          url
        }
        variants(first: 1) {
          nodes {
            id
            price
            compareAtPrice
            availableForSale
            inventoryQuantity
          }
        }
      }
    }
  }
`;

export async function fetchShopifyProducts(
  admin: { graphql: (query: string, options?: Record<string, unknown>) => Promise<Response> },
  limit = 50,
): Promise<{ products: ShopifyFetchedProduct[]; error: string | null }> {
  try {
    const response = await admin.graphql(PRODUCTS_QUERY, {
      variables: { first: limit },
    });
    const json = await response.json();

    if (json.errors?.length) {
      return {
        products: [],
        error: json.errors.map((e: { message: string }) => e.message).join(", "),
      };
    }

    const nodes = json?.data?.products?.nodes ?? [];
    const products: ShopifyFetchedProduct[] = [];

    for (const node of nodes) {
      const variant = node.variants?.nodes?.[0];
      if (!variant) continue;

      const priceCents = Math.round(parseFloat(variant.price || "0") * 100);
      const compareAtCents = variant.compareAtPrice
        ? Math.round(parseFloat(variant.compareAtPrice) * 100)
        : null;

      products.push({
        shopifyProductId: node.id,
        shopifyVariantId: variant.id,
        title: node.title,
        handle: node.handle,
        vendor: node.vendor || "",
        imageUrl: node.featuredImage?.url ?? null,
        priceCents: Number.isFinite(priceCents) ? priceCents : 0,
        compareAtCents:
          compareAtCents && Number.isFinite(compareAtCents) ? compareAtCents : null,
        available: Boolean(variant.availableForSale),
        inventoryQuantity:
          typeof variant.inventoryQuantity === "number"
            ? variant.inventoryQuantity
            : null,
        tags: Array.isArray(node.tags) ? node.tags : [],
        productType: node.productType || "",
      });
    }

    return { products, error: null };
  } catch (err) {
    return {
      products: [],
      error: err instanceof Error ? err.message : "Failed to fetch Shopify products",
    };
  }
}

export function inferCategoryFromProduct(product: ShopifyFetchedProduct): RoutineCategory {
  const haystack = `${product.productType} ${product.tags.join(" ")} ${product.title}`.toLowerCase();
  if (/(shampoo|conditioner|scalp|hair|curl|mask)/.test(haystack)) return "haircare";
  if (/(makeup|tint|blush|lip|mascara|primer|foundation)/.test(haystack)) return "makeup";
  if (/(protein|whey|creatine|electrolyte|workout|fitness|recovery|magnesium)/.test(haystack)) return "fitness";
  if (/(beard|shave|grooming|razor|balm|aftershave)/.test(haystack)) return "grooming";
  if (/(body wash|deodorant|soap|candle|mist|essential|lotion)/.test(haystack)) return "essentials";
  return "skincare";
}

export function inferSlotFromProduct(product: ShopifyFetchedProduct): string {
  const t = `${product.productType} ${product.title}`.toLowerCase();
  if (/(cleanser|wash|shampoo)/.test(t)) return "cleanser";
  if (/(spf|sunscreen|defense)/.test(t)) return "spf";
  if (/(serum|drops|elixir|oil)/.test(t)) return "serum";
  if (/(moisturizer|cream|lotion)/.test(t)) return "moisturizer";
  if (/(mask)/.test(t)) return "mask";
  if (/(primer)/.test(t)) return "primer";
  if (/(tint|foundation)/.test(t)) return "complexion";
  if (/(lip|cheek|blush)/.test(t)) return "color";
  if (/(electrolyte|hydration)/.test(t)) return "hydration";
  if (/(protein|whey|supplement)/.test(t)) return "supplement";
  if (/(magnesium|recovery|sleep)/.test(t)) return "recovery";
  return "treatment";
}

export function toProductMappingInput(
  shop: string,
  p: ShopifyFetchedProduct,
): Omit<ProductMappingDTO, "id"> {
  const budgetTier =
    p.priceCents >= 5500 ? "luxury" : p.priceCents >= 3400 ? "mid" : "essential";

  return {
    shop,
    shopifyProductId: p.shopifyProductId,
    shopifyVariantId: p.shopifyVariantId,
    title: p.title,
    handle: p.handle,
    vendor: p.vendor,
    imageUrl: p.imageUrl,
    priceCents: p.priceCents,
    compareAtCents: p.compareAtCents,
    currency: "USD",
    available: p.available,
    inventoryQuantity: p.inventoryQuantity,
    category: inferCategoryFromProduct(p),
    slotType: inferSlotFromProduct(p),
    timeOfDay: "both",
    goals: ["hydration", "minimal"],
    skinOrHairTypes: ["balanced"],
    budgetTier,
    tags: p.tags,
    priority: 75,
    ruleNotes: "Imported from Shopify catalog",
    excludeIfTags: [],
  };
}
