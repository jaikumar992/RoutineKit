import type { ProductMappingDTO, RoutineCategory } from "../types/routine";

export interface ShopifyFetchedVariant {
  id: string;
  title: string;
  priceCents: number;
  compareAtCents: number | null;
  available: boolean;
  inventoryQuantity: number | null;
}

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
  collections: string[];
  variants: ShopifyFetchedVariant[];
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
        collections(first: 5) {
          nodes {
            title
            handle
          }
        }
        variants(first: 5) {
          nodes {
            id
            title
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
  limit = 100,
): Promise<{ products: ShopifyFetchedProduct[]; error: string | null }> {
  try {
    const response = await admin.graphql(PRODUCTS_QUERY, {
      variables: { first: Math.min(limit, 100) },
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
      const variantNodes = Array.isArray(node.variants?.nodes) ? node.variants.nodes : [];
      if (variantNodes.length === 0) continue;

      const parsedVariants: ShopifyFetchedVariant[] = variantNodes.map(
        (v: {
          id: string;
          title?: string;
          price?: string;
          compareAtPrice?: string | null;
          availableForSale?: boolean;
          inventoryQuantity?: number | null;
        }) => {
          const priceCents = Math.round(parseFloat(v.price || "0") * 100);
          const compareAtCents = v.compareAtPrice
            ? Math.round(parseFloat(v.compareAtPrice) * 100)
            : null;
          return {
            id: v.id,
            title: v.title || "Default Title",
            priceCents: Number.isFinite(priceCents) ? priceCents : 0,
            compareAtCents:
              compareAtCents && Number.isFinite(compareAtCents) ? compareAtCents : null,
            available: Boolean(v.availableForSale),
            inventoryQuantity:
              typeof v.inventoryQuantity === "number" ? v.inventoryQuantity : null,
          };
        },
      );

      const primary = parsedVariants[0];
      const collectionNames = Array.isArray(node.collections?.nodes)
        ? node.collections.nodes.map((c: { title?: string }) => c.title || "").filter(Boolean)
        : [];

      products.push({
        shopifyProductId: node.id,
        shopifyVariantId: primary.id,
        title: node.title,
        handle: node.handle,
        vendor: node.vendor || "",
        imageUrl: node.featuredImage?.url ?? null,
        priceCents: primary.priceCents,
        compareAtCents: primary.compareAtCents,
        available: primary.available,
        inventoryQuantity: primary.inventoryQuantity,
        tags: Array.isArray(node.tags) ? node.tags : [],
        productType: node.productType || "",
        collections: collectionNames,
        variants: parsedVariants,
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
  const haystack = `${product.productType} ${product.tags.join(" ")} ${product.collections.join(" ")} ${product.title}`.toLowerCase();
  if (/(shampoo|conditioner|scalp|hair|curl)/.test(haystack)) return "haircare";
  if (/(makeup|tint|blush|lip|mascara|primer|foundation)/.test(haystack)) return "makeup";
  if (/(protein|whey|creatine|electrolyte|workout|fitness|recovery|magnesium|gym)/.test(haystack)) return "fitness";
  if (/(beard|shave|grooming|razor|aftershave)/.test(haystack)) return "grooming";
  if (/(body wash|deodorant|soap|candle|essential|lotion)/.test(haystack)) return "essentials";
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

export function inferTimeOfDayFromSlot(slotType: string): "am" | "pm" | "both" {
  if (slotType === "spf" || slotType === "primer" || slotType === "complexion" || slotType === "hydration") return "am";
  if (slotType === "mask" || slotType === "recovery") return "pm";
  return "both";
}

export function toProductMappingInput(
  shop: string,
  p: ShopifyFetchedProduct,
  overrides?: Partial<Pick<ProductMappingDTO, "category" | "goals" | "skinOrHairTypes" | "priority" | "shopifyVariantId" | "priceCents" | "available" | "inventoryQuantity">>,
): Omit<ProductMappingDTO, "id"> {
  const priceCents = overrides?.priceCents ?? p.priceCents;
  const budgetTier =
    priceCents >= 5500 ? "luxury" : priceCents >= 3400 ? "mid" : "essential";
  const slotType = inferSlotFromProduct(p);

  return {
    shop,
    shopifyProductId: p.shopifyProductId,
    shopifyVariantId: overrides?.shopifyVariantId ?? p.shopifyVariantId,
    title: p.title,
    handle: p.handle,
    vendor: p.vendor,
    imageUrl: p.imageUrl,
    priceCents,
    compareAtCents: p.compareAtCents,
    currency: "USD",
    available: overrides?.available ?? p.available,
    inventoryQuantity: overrides?.inventoryQuantity ?? p.inventoryQuantity,
    category: overrides?.category ?? inferCategoryFromProduct(p),
    slotType,
    timeOfDay: inferTimeOfDayFromSlot(slotType),
    goals: overrides?.goals ?? ["hydration", "minimal"],
    skinOrHairTypes: overrides?.skinOrHairTypes ?? ["balanced"],
    budgetTier,
    tags: p.tags,
    priority: overrides?.priority ?? 80,
    ruleNotes: p.collections.length > 0 ? `Collection: ${p.collections.join(", ")}` : "Imported from Shopify catalog",
    excludeIfTags: [],
  };
}
