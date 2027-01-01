import type { Locale, ProductId, RegionId } from "./types";

export type CheckProductId = Exclude<ProductId, "full">;

export interface ProductRoute {
  id: ProductId;
  path: Record<Locale, string>;
}

export const PRODUCT_PATHS: Record<ProductId, Record<Locale, string>> = {
  full: { nl: "plan", fr: "plan" },
  battery: { nl: "batterij", fr: "batterie" },
  solar: { nl: "zonnepanelen", fr: "panneaux" },
  heatpump: { nl: "warmtepomp", fr: "pompe-a-chaleur" },
  renovation: { nl: "renovatie", fr: "renovation" },
};

export function productPath(region: RegionId, product: ProductId): string {
  const locale: Locale = region === "wallonie" ? "fr" : "nl";
  return `/${region}/${PRODUCT_PATHS[product][locale]}`;
}

export function parseProductSlug(region: RegionId, slug: string): ProductId | null {
  const locale: Locale = region === "wallonie" ? "fr" : "nl";
  const entry = (Object.entries(PRODUCT_PATHS) as [ProductId, Record<Locale, string>][]).find(([, paths]) => paths[locale] === slug);
  return entry?.[0] ?? null;
}

export function isCheckProduct(value: unknown): value is CheckProductId {
  return value === "battery" || value === "solar" || value === "heatpump" || value === "renovation";
}

export function isProductId(value: unknown): value is ProductId {
  return value === "full" || isCheckProduct(value);
}
