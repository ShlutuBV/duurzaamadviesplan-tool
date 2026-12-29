import type { Locale, RegionId } from "./types";

export interface RegionConfig {
  id: RegionId;
  path: string;
  locale: Locale;
  brand: string;
  domain: string;
  country: string;
  labelName: string;
  fuelDefault: "m3" | "liter";
  accent: string;
}

export const REGIONS: Record<RegionId, RegionConfig> = {
  vlaanderen: {
    id: "vlaanderen",
    path: "/vlaanderen",
    locale: "nl",
    brand: "Duurzaam Adviesplan",
    domain: "duurzaamadviesplan.be",
    country: "Vlaanderen",
    labelName: "EPC",
    fuelDefault: "m3",
    accent: "#1f7a4d",
  },
  nederland: {
    id: "nederland",
    path: "/nederland",
    locale: "nl",
    brand: "Duurzaam Adviesplan",
    domain: "duurzaamadviesplan.nl",
    country: "Nederland",
    labelName: "Energielabel",
    fuelDefault: "m3",
    accent: "#1f7a4d",
  },
  wallonie: {
    id: "wallonie",
    path: "/wallonie",
    locale: "fr",
    brand: "Plan Rénovation Durable",
    domain: "planrenovationdurable.be",
    country: "Wallonie",
    labelName: "PEB",
    fuelDefault: "liter",
    accent: "#1f7a4d",
  },
};

export function isRegionId(value: string): value is RegionId {
  return value === "vlaanderen" || value === "nederland" || value === "wallonie";
}

export const VERIFIED_ON = "december 2026";

export function verifiedOn(region: RegionId): string {
  if (region === "wallonie") return "28 décembre 2026";
  if (region === "vlaanderen") return "28 december 2026";
  return VERIFIED_ON;
}
