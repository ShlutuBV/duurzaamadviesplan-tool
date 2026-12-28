import type { Locale } from "./types";

export function euro(value: number, locale: Locale, digits = 0): string {
  return new Intl.NumberFormat(locale === "fr" ? "fr-BE" : "nl-BE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
}

export function num(value: number, locale: Locale, digits = 0): string {
  return new Intl.NumberFormat(locale === "fr" ? "fr-BE" : "nl-BE", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
}

export function rangeEuro(low: number, high: number, locale: Locale): string {
  return `${euro(low, locale)} – ${euro(high, locale)}`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function round(value: number, digits = 0): number {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}
