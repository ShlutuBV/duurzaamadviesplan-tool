import { dwellingAgeYears, vatRate } from "../rules/belgium";
import { clamp, round } from "../format";
import type { Questionnaire, RegionId } from "../types";

export interface BatteryCheckNumbers {
  dataSource: "meter" | "estimate";
  annualImportKwh: number;
  annualExportKwh: number;
  solarYieldKwh: number;
  selfConsumptionWithout: number;
  selfConsumptionWith: number;
  extraSelfKwh: number;
  peakWithoutKw: number;
  peakWithKw: number;
  capacityCostWithout: number;
  capacityCostWith: number;
  capacitySaveEur: number;
  energySaveEur: number;
  dynamicSaveEur: number;
  annualSaveEur: number;
  investmentInclEur: number;
  vatRate: number;
  paybackYears: number | null;
  paybackOptimisticYears: number | null;
  paybackPessimisticYears: number | null;
  profitable: boolean;
  reasons: string[];
}

const CAPACITY_EUR_PER_KW = 56;

function prices(region: RegionId, q: Questionnaire) {
  if (region === "nederland") {
    const terug = q.terugleverkosten ?? 0.08;
    return { electricity: 0.3, injection: Math.max(0, 0.075 - terug * 0.15), terug, self: 0.32 };
  }
  if (region === "wallonie") {
    return { electricity: q.tariff === "dual" ? 0.33 : 0.34, injection: 0.045, terug: 0, self: 0.3 };
  }
  return { electricity: 0.32, injection: 0.04, terug: 0, self: 0.32 };
}

function solarYield(q: Questionnaire): number {
  const orientation: Record<Questionnaire["solarOrientation"], number> = {
    south: 950,
    southwest: 920,
    southeast: 920,
    eastwest: 850,
    east: 800,
    west: 800,
    north: 620,
    unknown: 875,
  };
  const shading = q.shading === "heavy" ? 0.8 : q.shading === "light" ? 0.92 : 1;
  const kwp = q.solarKwp > 0 ? q.solarKwp : 4;
  return kwp * orientation[q.solarOrientation] * shading * 0.85;
}

function payback(investment: number, saving: number): number | null {
  if (saving <= 0) return null;
  return round(investment / saving, 1);
}

export function calculateBatteryCheck(region: RegionId, q: Questionnaire): BatteryCheckNumbers {
  const p = prices(region, q);
  const yieldKwh = q.solar ? solarYield(q) : 0;
  const meterImport = q.meter?.annualImportKwh;
  const meterExport = q.meter?.annualExportKwh;
  const dataSource: "meter" | "estimate" = meterImport != null || meterExport != null ? "meter" : "estimate";
  const annualImportKwh = meterImport ?? q.electricityKwh;
  const estimatedExport = Math.max(0, yieldKwh * (1 - p.self));
  const annualExportKwh = meterExport ?? (q.injectionKwh > 0 ? q.injectionKwh : estimatedExport);
  const usedYield = yieldKwh > 0 ? yieldKwh : annualExportKwh / Math.max(0.05, 1 - p.self);
  const selfWithout = usedYield > 0 ? clamp(1 - annualExportKwh / usedYield, 0.05, 0.95) : p.self;

  const batteryKwh = 5;
  const cycles = 220;
  const extraSelfKwh = Math.min(annualExportKwh * 0.55, batteryKwh * cycles) * 0.9;
  const selfWith = usedYield > 0 ? clamp(selfWithout + extraSelfKwh / usedYield, selfWithout, 0.92) : selfWithout;

  const peakWithoutKw = q.peakKw && q.peakKw > 0 ? q.peakKw : q.meter?.peakKw && q.meter.peakKw > 0 ? q.meter.peakKw : round(2.4 + q.householdSize * 0.35, 2);
  const peakShave = region === "vlaanderen" ? Math.min(1.1, Math.max(0.3, batteryKwh * 0.16)) : 0;
  const peakWithKw = round(Math.max(2.5, peakWithoutKw - peakShave), 2);
  const capacityCostWithout = region === "vlaanderen" ? round(peakWithoutKw * CAPACITY_EUR_PER_KW) : 0;
  const capacityCostWith = region === "vlaanderen" ? round(peakWithKw * CAPACITY_EUR_PER_KW) : 0;
  const capacitySaveEur = Math.max(0, capacityCostWithout - capacityCostWith);

  const spread = p.electricity - p.injection + (region === "nederland" ? p.terug : 0);
  const energySaveEur = extraSelfKwh * spread;
  const dynamicSaveEur = q.contract === "dynamic" ? extraSelfKwh * 0.045 : 0;
  const annualSaveEur = round(energySaveEur + capacitySaveEur + dynamicSaveEur);

  const vat = region === "nederland" ? 0.21 : vatRate(q, "battery");
  const investmentInclEur = round((900 + batteryKwh * 580) * (region === "nederland" ? 1 : (1 + vat) / 1.06));
  const paybackYears = payback(investmentInclEur, annualSaveEur);
  const paybackOptimisticYears = payback(investmentInclEur, annualSaveEur * 1.2);
  const paybackPessimisticYears = payback(investmentInclEur, annualSaveEur * 0.8);

  const reasons: string[] = [];
  if (!q.solar) reasons.push("no_solar");
  if (q.ownership !== "owner" && q.ownership !== "buyer") reasons.push("not_owner");
  if (annualExportKwh < 800) reasons.push("low_export");
  if (selfWithout >= 0.7) reasons.push("already_high_self");
  if (paybackYears === null || paybackYears > 12) reasons.push("long_payback");
  if (region === "nederland") reasons.push("nl_no_salderen");
  if (region === "vlaanderen") reasons.push("vl_no_battery_premium");

  const profitable = q.solar && annualExportKwh >= 800 && selfWithout < 0.7 && paybackYears !== null && paybackYears <= 12;

  return {
    dataSource,
    annualImportKwh: round(annualImportKwh),
    annualExportKwh: round(annualExportKwh),
    solarYieldKwh: round(usedYield),
    selfConsumptionWithout: round(selfWithout, 2),
    selfConsumptionWith: round(selfWith, 2),
    extraSelfKwh: round(extraSelfKwh),
    peakWithoutKw,
    peakWithKw,
    capacityCostWithout,
    capacityCostWith,
    capacitySaveEur: round(capacitySaveEur),
    energySaveEur: round(energySaveEur),
    dynamicSaveEur: round(dynamicSaveEur),
    annualSaveEur,
    investmentInclEur,
    vatRate: vat,
    paybackYears,
    paybackOptimisticYears,
    paybackPessimisticYears,
    profitable,
    reasons,
  };
}

export function batteryVatNote(region: RegionId, q: Questionnaire): string {
  if (region === "nederland") return "In Nederland geldt 21% btw op een thuisbatterij.";
  const age = dwellingAgeYears(q, 2026);
  if (region === "vlaanderen") {
    if (age != null && age <= 10) return "Woning niet ouder dan 10 jaar: doorgaans 21% btw. Er is geen Vlaamse batterijpremie.";
    return "Woning ouder dan 10 jaar: vaak 6% btw. Er is geen Vlaamse batterijpremie; het loket is dicht sinds 1 juli 2026.";
  }
  if (age != null && age <= 10) return "Logement de moins de 10 ans: TVA généralement 21%. Pas de prime batterie en Wallonie dans cette estimation.";
  return "Logement de plus de 10 ans: TVA souvent 6%. Pas de prime batterie dans cette estimation.";
}
