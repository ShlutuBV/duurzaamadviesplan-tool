import { optionLabels } from "./copy";
import type { Locale, Traffic } from "./types";

export function fuelUnitLabel(unit: string, locale: Locale): string {
  if (unit === "liter") return locale === "fr" ? "litres" : "liter";
  if (unit === "kwh") return "kWh";
  if (unit === "none") return "";
  return "m³";
}

export function trafficLabel(status: Traffic, locale: Locale): string {
  if (locale === "fr") return status === "red" ? "faible" : status === "orange" ? "moyen" : "bon";
  return status === "red" ? "zwak" : status === "orange" ? "matig" : "goed";
}

export function componentDetail(detail: string, locale: Locale): string {
  const labels = optionLabels[locale];
  const maps = [labels.insulation, labels.glazing, labels.heating, labels.ventilation] as Record<string, string>[];
  for (const map of maps) {
    if (detail in map) return map[detail];
  }
  if (detail === "Niet aanwezig" || detail === "niet aanwezig") return locale === "fr" ? "Absent" : "Niet aanwezig";
  if (detail === "Absent" || detail === "absent") return "Absent";
  return detail;
}
