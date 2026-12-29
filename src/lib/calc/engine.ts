import { resolveEnvelope } from "../defaults";
import { clamp, round } from "../format";
import { verifiedOn } from "../regions";
import {
  WA_CRITICAL_WARNING,
  flemishLoan,
  flemishPremium,
  flemishProfileNotes,
  labelAtLeast,
  requiredWalloonLabel,
  resolveFlemishCategory,
  vatNote,
  walloonCategory,
  walloonEligibility,
  walloonEligibleMeasure,
  walloonLoan,
  walloonProfileNotes,
  walloonReductionRate,
} from "../rules/belgium";
import type {
  CalculationResult,
  ComponentStatus,
  Glazing,
  HeatingSystem,
  InsulationLevel,
  MeasureId,
  MeasureResult,
  Orientation,
  Questionnaire,
  Range,
  RegionId,
  ScenarioResult,
  SubsidyLine,
  Traffic,
  Verdict,
} from "../types";

const U_ROOF: Record<Exclude<InsulationLevel, "unknown">, number> = {
  none: 2.4,
  poor: 1.4,
  moderate: 0.7,
  good: 0.28,
  excellent: 0.16,
};
const U_WALL: Record<Exclude<InsulationLevel, "unknown">, number> = {
  none: 1.7,
  poor: 1.15,
  moderate: 0.55,
  good: 0.28,
  excellent: 0.18,
};
const U_FLOOR: Record<Exclude<InsulationLevel, "unknown">, number> = {
  none: 1.4,
  poor: 0.95,
  moderate: 0.5,
  good: 0.28,
  excellent: 0.18,
};
const U_GLASS: Record<Exclude<Glazing, "unknown">, number> = {
  single: 5.1,
  double: 2.8,
  hr: 1.2,
  triple: 0.7,
};

const ORIENTATION_YIELD: Record<Orientation, number> = {
  south: 950,
  southwest: 920,
  southeast: 920,
  eastwest: 850,
  east: 800,
  west: 800,
  north: 620,
  unknown: 875,
};

const SHADING = { none: 1, light: 0.92, heavy: 0.8 } as const;

function L(region: RegionId, nl: string, fr: string): string {
  return region === "wallonie" ? fr : nl;
}

function prices(region: RegionId, q: Questionnaire) {
  if (region === "nederland") {
    const terug = q.terugleverkosten ?? 0.08;
    return {
      electricity: 0.3,
      injection: Math.max(0, 0.075 - terug * 0.15),
      gas: 1.45,
      oil: 1.15,
      terugleverkosten: terug,
      capacityEurPerKw: 0,
      selfConsumption: 0.32,
      co2Electricity: 0.268,
      co2Gas: 1.78,
      co2Oil: 2.65,
    };
  }
  if (region === "wallonie") {
    return {
      electricity: q.tariff === "dual" ? 0.33 : 0.34,
      injection: 0.045,
      gas: 1.12,
      oil: 1.08,
      terugleverkosten: 0,
      capacityEurPerKw: 0,
      selfConsumption: 0.3,
      co2Electricity: 0.167,
      co2Gas: 1.78,
      co2Oil: 2.65,
    };
  }
  return {
    electricity: 0.32,
    injection: 0.04,
    gas: 1.15,
    oil: 1.08,
    terugleverkosten: 0,
    capacityEurPerKw: 56,
    selfConsumption: 0.32,
    co2Electricity: 0.167,
    co2Gas: 1.78,
    co2Oil: 2.65,
  };
}

function heatingEfficiency(system: HeatingSystem): number {
  switch (system) {
    case "gas_condensing":
      return 0.92;
    case "gas_old":
      return 0.75;
    case "oil":
      return 0.8;
    case "heatpump_air":
      return 3.2;
    case "heatpump_ground":
      return 4.1;
    case "hybrid":
      return 1.6;
    case "electric":
      return 1;
    case "district":
      return 0.95;
    case "pellet":
      return 0.85;
    default:
      return 0.7;
  }
}

function geometry(q: Questionnaire) {
  const area = clamp(q.floorAreaM2, 30, 600);
  const floors = q.propertyType === "apartment" ? 1 : 2;
  const footprint = area / floors;
  const roofArea = q.roofType === "flat" ? footprint * 1.02 : footprint * 1.25;
  const wallFactor =
    q.propertyType === "detached" ? 1.15 : q.propertyType === "semi" || q.propertyType === "corner" ? 0.9 : q.propertyType === "apartment" ? 0.35 : 0.62;
  const wallArea = Math.sqrt(footprint) * 4 * 2.6 * floors * wallFactor;
  const windowArea = area * 0.18;
  const floorArea = q.propertyType === "apartment" ? area * 0.15 : footprint;
  return { area, roofArea, wallArea, windowArea, floorArea };
}

function envelopeLoss(q: Questionnaire, env: ReturnType<typeof resolveEnvelope>): number {
  const g = geometry(q);
  const roof = env.roof === "unknown" ? "moderate" : env.roof;
  const walls = env.walls === "unknown" ? "moderate" : env.walls;
  const floor = env.floor === "unknown" ? "moderate" : env.floor;
  const glass = env.glazing === "unknown" ? "double" : env.glazing;
  const ua =
    g.roofArea * U_ROOF[roof] +
    g.wallArea * U_WALL[walls] +
    g.floorArea * U_FLOOR[floor] +
    g.windowArea * U_GLASS[glass];
  const ventilation = q.ventilation === "balanced_d" ? 0.35 : q.ventilation === "mechanical_c" ? 0.55 : 0.75;
  return ua * 1.15 + g.area * ventilation;
}

function modeledHeatDemand(q: Questionnaire, env: ReturnType<typeof resolveEnvelope>): number {
  const loss = envelopeLoss(q, env);
  const hdd = 2100;
  const modeled = (loss * hdd * 24) / 1000 * 0.42 + 600 + q.householdSize * 280;
  const actualUseful = actualUsefulHeat(q);
  if (actualUseful <= 0) return modeled;
  return modeled * 0.35 + actualUseful * 0.65;
}

function actualUsefulHeat(q: Questionnaire): number {
  const efficiency = heatingEfficiency(q.heating);
  if (q.fuelUnit === "m3") return q.fuelAmount * 9.77 * efficiency;
  if (q.fuelUnit === "liter") return q.fuelAmount * 10 * efficiency;
  if (q.fuelUnit === "kwh") return q.fuelAmount * efficiency;
  return 0;
}

function solarYield(q: Questionnaire): number {
  if (!q.solar || q.solarKwp <= 0) return 0;
  const orientation = q.solarOrientation === "unknown" ? q.orientation : q.solarOrientation;
  return q.solarKwp * ORIENTATION_YIELD[orientation] * SHADING[q.shading] * 0.85;
}

const INSULATION_POINTS: Record<Exclude<InsulationLevel, "unknown">, number> = {
  none: 1,
  poor: 0.78,
  moderate: 0.48,
  good: 0.2,
  excellent: 0.08,
};
const GLASS_POINTS: Record<Exclude<Glazing, "unknown">, number> = {
  single: 1,
  double: 0.62,
  hr: 0.22,
  triple: 0.08,
};

function envelopeIndex(q: Questionnaire, env: ReturnType<typeof resolveEnvelope>): number {
  const roof = env.roof === "unknown" ? "moderate" : env.roof;
  const walls = env.walls === "unknown" ? "moderate" : env.walls;
  const floor = env.floor === "unknown" ? "moderate" : env.floor;
  const glass = env.glazing === "unknown" ? "double" : env.glazing;
  const heat =
    q.heating === "heatpump_air" || q.heating === "heatpump_ground"
      ? 0.12
      : q.heating === "hybrid"
        ? 0.28
        : q.heating === "gas_condensing" || q.heating === "district"
          ? 0.42
          : 0.78;
  return (
    INSULATION_POINTS[roof] * 0.28 +
    INSULATION_POINTS[walls] * 0.3 +
    INSULATION_POINTS[floor] * 0.12 +
    GLASS_POINTS[glass] * 0.16 +
    heat * 0.14
  );
}

function scoreFromDemand(region: RegionId, q: Questionnaire, heatKwh: number, solarKwh: number): number {
  const env = resolveEnvelope(q);
  const index = envelopeIndex(q, env);
  const area = clamp(q.floorAreaM2, 30, 600);
  const intensity = heatKwh / area;
  const intensityAdj = clamp((intensity - 90) / 220, -0.12, 0.18);
  const solarAdj = solarKwh > 0 ? -0.08 : 0;
  const combined = clamp(index + intensityAdj + solarAdj, 0.05, 1);
  if (region === "vlaanderen") return round(40 + combined * 560);
  if (region === "wallonie") return round(25 + combined * 540);
  return round(25 + combined * 340);
}

export function labelFor(region: RegionId, score: number): string {
  if (region === "vlaanderen") {
    if (score <= 0) return "A+";
    if (score <= 100) return "A";
    if (score <= 200) return "B";
    if (score <= 300) return "C";
    if (score <= 400) return "D";
    if (score <= 500) return "E";
    if (score <= 600) return "F";
    return "G";
  }
  if (region === "wallonie") {
    if (score <= 0) return "A++";
    if (score <= 45) return "A+";
    if (score <= 85) return "A";
    if (score <= 170) return "B";
    if (score <= 255) return "C";
    if (score <= 340) return "D";
    if (score <= 425) return "E";
    if (score <= 510) return "F";
    return "G";
  }
  if (score <= 0) return "A++++";
  if (score <= 50) return "A+++";
  if (score <= 75) return "A++";
  if (score <= 105) return "A+";
  if (score <= 160) return "A";
  if (score <= 190) return "B";
  if (score <= 250) return "C";
  if (score <= 290) return "D";
  if (score <= 335) return "E";
  if (score <= 380) return "F";
  return "G";
}

function knownLabelScore(region: RegionId, label: string): number | null {
  const key = label.trim().toUpperCase();
  if (!key || key === "UNKNOWN") return null;
  const table: Record<string, Record<string, number>> = {
    vlaanderen: { "A+": 0, A: 80, B: 160, C: 250, D: 350, E: 450, F: 560, G: 640 },
    wallonie: { "A++": 0, "A+": 30, A: 70, B: 140, C: 220, D: 300, E: 390, F: 470, G: 560 },
    nederland: { "A++++": 0, "A+++": 40, "A++": 65, "A+": 90, A: 140, B: 180, C: 230, D: 275, E: 315, F: 360, G: 420 },
  };
  return table[region][key] ?? null;
}

function trafficForInsulation(level: InsulationLevel): Traffic {
  if (level === "none" || level === "poor") return "red";
  if (level === "moderate" || level === "unknown") return "orange";
  return "green";
}

function trafficForGlass(level: Glazing): Traffic {
  if (level === "single") return "red";
  if (level === "double" || level === "unknown") return "orange";
  return "green";
}

function range(mid: number): Range {
  return { low: round(mid * 0.85), mid: round(mid), high: round(mid * 1.15) };
}

function payback(net: number, saving: number): number | null {
  if (saving <= 15) return null;
  return round(net / saving, 1);
}

function vlSubsidy(q: Questionnaire, id: MeasureId, investment: number, roofAreaM2: number): { amount: number; note: string } {
  const premium = flemishPremium(q, id, investment, roofAreaM2);
  return { amount: premium.amount, note: `${premium.note} ${vatNote("vlaanderen", q, id)}` };
}

function nlSubsidy(id: MeasureId, q: Questionnaire, area: { roofArea: number; wallArea: number; floorArea: number; windowArea: number }, combo: boolean): { amount: number; note: string } {
  const double = combo ? 2 : 1;
  const note2027 = "ISDE-bedragen 2027, aanvragen vanaf 5 januari 2027. Het budget 2026 is uitgeput. Isolatie verdubbelt bij een tweede maatregel binnen 24 maanden.";
  if (id === "roof") return { amount: round(Math.min(area.roofArea, 200) * 16.25 * double), note: note2027 };
  if (id === "walls") return { amount: round(Math.min(area.wallArea, 170) * 5.25 * double), note: `${note2027} Gerekend als spouwmuurisolatie.` };
  if (id === "floor") return { amount: round(Math.min(area.floorArea, 130) * 5.5 * double), note: note2027 };
  if (id === "windows") return { amount: round(Math.min(area.windowArea, 45) * 30 * double), note: `${note2027} HR++ in bestaande kozijnen: € 30/m² in 2027.` };
  if (id === "heatpump") {
    const kw = clamp(q.floorAreaM2 / 18, 4, 12);
    return { amount: round(1025 + kw * 120 + 250), note: "ISDE 2027 lucht-water: startbedrag € 1.025 + € 120/kW + labelbonus € 250. Slimme aansturing kan € 200 extra geven." };
  }
  if (id === "hybrid") {
    const kw = clamp(q.floorAreaM2 / 22, 3, 8);
    return { amount: round(1025 + kw * 120), note: "ISDE hybride warmtepomp, indicatief op basis van het 2027-tarief per kW." };
  }
  if (id === "hp_boiler") return { amount: 725, note: "ISDE warmtepompboiler, indicatief." };
  if (id === "ventilation") return { amount: combo ? 400 : 0, note: "Ventilatie komt in aanmerking als die samen met isolatie wordt uitgevoerd." };
  return { amount: 0, note: "Geen ISDE voor deze maatregel." };
}

function waSubsidy(
  q: Questionnaire,
  id: MeasureId,
  investment: number,
  currentLabel: string,
): { amount: number; note: string } {
  const check = walloonEligibility(q, currentLabel);
  const cat = walloonCategory(q);
  const vat = vatNote("wallonie", q, id);
  if (!walloonEligibleMeasure(id)) {
    return {
      amount: 0,
      note: `Pas de réduction Rénopack pour cette mesure. Photovoltaïque, batterie et borne ne figurent pas sur la liste des travaux éligibles. ${vat}`,
    };
  }
  if (!check.eligibleProject) {
    return { amount: 0, note: `${check.reasons.join(" ") || "Projet non éligible au régime wallon actuel."} ${vat}` };
  }
  if (cat === "C4") {
    return { amount: 0, note: `Catégorie C4: Rénoprêt à taux préférentiel, sans réduction du montant à rembourser. ${vat}` };
  }
  const rate = walloonReductionRate(q);
  if (rate <= 0) {
    return { amount: 0, note: `Réduction Rénopack non chiffrée pour ce profil. ${vat}` };
  }
  return {
    amount: round(investment * rate),
    note: `Rénopack ${cat}: réduction indicative de ${Math.round(rate * 100)}% du montant des travaux éligibles, imputée sur le prêt. Ce n'est pas une prime versée en cash. ${vat}`,
  };
}

function verdictFor(paybackYears: number | null, interest: number, applicable: boolean, alreadyDone: boolean, honestBlock: boolean): Verdict {
  if (!applicable || alreadyDone || honestBlock) return "not_priority";
  if (paybackYears !== null && paybackYears <= 12 && interest >= 3) return "recommended";
  if (paybackYears !== null && paybackYears <= 18) return "consider";
  if (interest >= 4 && (paybackYears === null || paybackYears <= 22)) return "consider";
  return "not_priority";
}

function estimatePeak(q: Questionnaire): number {
  if (q.peakKw && q.peakKw > 0) return q.peakKw;
  if (q.meter?.peakKw) return q.meter.peakKw;
  let peak = 2.4 + q.householdSize * 0.35;
  if (q.ev === "yes" || q.charger === "yes") peak += 3.2;
  if (q.heating === "heatpump_air" || q.heating === "heatpump_ground") peak += 1.8;
  if (q.airco) peak += 0.8;
  return round(peak, 2);
}

export function calculate(region: RegionId, q: Questionnaire): CalculationResult {
  const p = prices(region, q);
  const env = resolveEnvelope(q);
  const g = geometry(q);
  const heat = modeledHeatDemand(q, env);
  const yieldKwh = solarYield(q);
  const modeledElec = 900 + q.householdSize * 550 + (q.heating.startsWith("heatpump") ? heat / heatingEfficiency(q.heating) : 0);
  const actualElec = q.meter?.annualImportKwh ?? q.electricityKwh;
  const actualFuel = q.fuelAmount;
  const fuelPrice = q.fuelUnit === "liter" ? p.oil : q.fuelUnit === "kwh" ? p.electricity : p.gas;
  const annualEnergyCost =
    actualElec * p.electricity +
    actualFuel * fuelPrice -
    (q.injectionKwh || q.meter?.annualExportKwh || 0) * p.injection +
    (region === "nederland" ? (q.injectionKwh || 0) * p.terugleverkosten : 0);

  let currentScore = scoreFromDemand(region, q, heat, yieldKwh);
  const known = knownLabelScore(region, q.currentLabel);
  if (known !== null) currentScore = round(currentScore * 0.45 + known * 0.55);
  const currentLabel = known !== null ? q.currentLabel.trim().toUpperCase() : labelFor(region, currentScore);

  const peakKw = estimatePeak(q);
  const capacityCost = region === "vlaanderen" ? round(peakKw * p.capacityEurPerKw) : 0;

  const roofWeak = env.roof === "none" || env.roof === "poor";
  const wallWeak = env.walls === "none" || env.walls === "poor";
  const floorWeak = env.floor === "none" || env.floor === "poor";
  const glassWeak = env.glazing === "single" || env.glazing === "double";
  const roofUpgrade = roofWeak || env.roof === "moderate";
  const wallUpgrade = wallWeak || env.walls === "moderate";
  const floorUpgrade = floorWeak || env.floor === "moderate";
  const envelopeWeak = roofWeak || wallWeak || glassWeak;

  const measures: MeasureResult[] = [];

  const add = (m: MeasureResult) => measures.push(m);

  const roofInvest = roofUpgrade ? g.roofArea * (q.roofType === "flat" ? 95 : 70) : 0;
  const roofSaveFuel = roofUpgrade ? heat * (roofWeak ? 0.18 : 0.08) : 0;
  add(measureShell(region, q, "roof", roofUpgrade, !roofUpgrade, roofInvest, roofSaveFuel, p, L(region, "Dakisolatie beperkt het grootste warmteverlies en maakt latere lage temperatuur mogelijk.", "L'isolation de toiture réduit la plus grande perte de chaleur.")));

  const wallInvest = wallUpgrade ? g.wallArea * (env.walls === "none" || env.walls === "poor" ? 32 : 85) : 0;
  add(measureShell(region, q, "walls", wallUpgrade, !wallUpgrade, wallInvest, wallUpgrade ? heat * (wallWeak ? 0.16 : 0.07) : 0, p, L(region, "Muurisolatie, bij voorkeur spouw als de gevel dat toelaat.", "Isolation des murs, de préférence dans la coulisse si la façade le permet.")));

  const floorInvest = floorUpgrade ? g.floorArea * 42 : 0;
  add(measureShell(region, q, "floor", floorUpgrade, !floorUpgrade, floorInvest, floorUpgrade ? heat * (floorWeak ? 0.08 : 0.04) : 0, p, L(region, "Vloerisolatie helpt vooral tegen koude vloeren.", "L'isolation du sol aide surtout contre les sols froids.")));

  const winInvest = glassWeak ? g.windowArea * (env.glazing === "single" ? 650 : 480) : 0;
  add(measureShell(region, q, "windows", glassWeak, !glassWeak, winInvest, glassWeak ? heat * 0.1 : 0, p, L(region, "Hoogrendementsglas vermindert tocht en koudeval.", "Le vitrage haut rendement réduit les courants d'air.")));

  const ventNeeded = q.ventilation !== "balanced_d" && (q.comfort.moisture >= 3 || roofWeak || wallWeak);
  add({
    id: "ventilation",
    applicable: ventNeeded,
    alreadyDone: q.ventilation === "balanced_d",
    investment: range(ventNeeded ? 5200 : 0),
    subsidy: 0,
    subsidyNote:
      region === "nederland"
        ? "ISDE ventilatie alleen in combinatie met isolatie."
        : subsidyFor(region, q, "ventilation", ventNeeded ? 5200 : 0, g, true, currentLabel).note,
    annualSavingEur: 0,
    annualSavingKwh: 0,
    annualSavingFuel: 0,
    fuelUnit: q.fuelUnit,
    co2Kg: 0,
    paybackYears: null,
    labelEffect: L(region, "comfort en vocht", "confort et humidité"),
    verdict: ventNeeded && q.comfort.moisture >= 4 ? "recommended" : ventNeeded ? "consider" : "not_priority",
    pros: [L(region, "Beperkt vocht en condens na isolatie", "Limite l'humidité et la condensation après isolation"), L(region, "Betere binnenluchtkwaliteit", "Meilleure qualité de l'air intérieur")],
    cons: [L(region, "Geen directe eurobesparing", "Pas d'économie directe en euros"), L(region, "Vraagt onderhoud van filters", "Demande un entretien des filtres")],
    watchouts: [L(region, "Isoleer niet verder zonder ventilatieplan als er al vocht of condens is.", "N'isolez pas davantage sans plan de ventilation s'il y a déjà de l'humidité ou de la condensation.")],
  });

  const hpPossible = q.heating !== "heatpump_air" && q.heating !== "heatpump_ground" && q.heating !== "district";
  const hpReady = !envelopeWeak || env.roof === "good" || env.roof === "excellent";
  const hpInvest = 15500;
  const usefulHeat = heat;
  const hpElec = usefulHeat / 3.2;
  const currentFuelCost = actualFuel * fuelPrice;
  const hpCost = hpElec * p.electricity;
  const hpSave = hpPossible ? Math.max(0, currentFuelCost - hpCost) : 0;
  const hpSubsidy = subsidyFor(region, q, "heatpump", hpInvest, g, true, currentLabel);
  add({
    id: "heatpump",
    applicable: hpPossible,
    alreadyDone: !hpPossible && (q.heating === "heatpump_air" || q.heating === "heatpump_ground"),
    investment: range(hpInvest),
    subsidy: hpSubsidy.amount,
    subsidyNote: hpSubsidy.note,
    annualSavingEur: round(hpSave),
    annualSavingKwh: round(hpElec),
    annualSavingFuel: round(actualFuel * 0.9),
    fuelUnit: q.fuelUnit,
    co2Kg: round(actualFuel * (q.fuelUnit === "liter" ? p.co2Oil : p.co2Gas) - hpElec * p.co2Electricity),
    paybackYears: payback(hpInvest - hpSubsidy.amount, hpSave),
    labelEffect: L(region, "sterke labelsprong na isolatie", "saut de label important après isolation"),
    verdict: verdictFor(payback(hpInvest - hpSubsidy.amount, hpSave), q.interest.heatpump, hpPossible, false, !hpReady),
    pros: [L(region, "Lager fossiel verbruik", "Moins de combustible fossile"), L(region, "Klaar voor elektrificatie", "Prêt pour l'électrification")],
    cons: [L(region, "Hoge investering", "Investissement élevé"), L(region, "Werkt matig in een slecht geïsoleerde woning", "Fonctionne mal dans un logement mal isolé")],
    watchouts: hpReady
      ? [L(region, "Controleer of radiatoren op lagere temperatuur volstaan.", "Vérifiez si les radiateurs suffisent à basse température.")]
      : [L(region, "Eerst dak, muren of glas verbeteren. Een volledige warmtepomp is nu nog niet prioritair.", "Améliorez d'abord la toiture, les murs ou le vitrage. Une pompe à chaleur complète n'est pas encore prioritaire.")],
  });

  const hybridPossible = hpPossible && (q.heating === "gas_condensing" || q.heating === "gas_old");
  const hybridSave = hybridPossible ? currentFuelCost * 0.28 : 0;
  const hybridInvest = 8500;
  const hybridSubsidy = subsidyFor(region, q, "hybrid", hybridInvest, g, true, currentLabel);
  add({
    id: "hybrid",
    applicable: hybridPossible,
    alreadyDone: q.heating === "hybrid",
    investment: range(hybridInvest),
    subsidy: hybridSubsidy.amount,
    subsidyNote: hybridSubsidy.note,
    annualSavingEur: round(hybridSave),
    annualSavingKwh: 0,
    annualSavingFuel: round(actualFuel * 0.35),
    fuelUnit: q.fuelUnit,
    co2Kg: round(actualFuel * 0.35 * p.co2Gas),
    paybackYears: payback(hybridInvest - hybridSubsidy.amount, hybridSave),
    labelEffect: L(region, "matige labelsprong", "saut de label modéré"),
    verdict: verdictFor(payback(hybridInvest - hybridSubsidy.amount, hybridSave), q.interest.heatpump, hybridPossible, q.heating === "hybrid", false),
    pros: [L(region, "Minder ingrijpend dan een volledige warmtepomp", "Moins lourd qu'une pompe à chaleur complète"), L(region, "Geschikt als de schil nog niet top is", "Adapté si l'enveloppe n'est pas encore optimale")],
    cons: [L(region, "Blijft deels op gas", "Reste en partie au gaz"), L(region, "Twee toestellen om te onderhouden", "Deux appareils à entretenir")],
    watchouts: [L(region, "Een hybride is een tussenstap, geen eindpunt richting fossielvrij.", "Une solution hybride est une étape, pas un point final vers un logement sans fossile.")],
  });

  const solarPossible = !q.solar && q.orientation !== "north" && q.shading !== "heavy";
  const newKwp = clamp(Math.round((actualElec / 900) * 10) / 10, 3.5, 8);
  const newYield = newKwp * ORIENTATION_YIELD[q.orientation] * SHADING[q.shading] * 0.85;
  const solarInvest = newKwp * 1250;
  const self = p.selfConsumption;
  const solarSave = solarPossible
    ? newYield * self * p.electricity + newYield * (1 - self) * p.injection - (region === "nederland" ? newYield * (1 - self) * p.terugleverkosten : 0)
    : 0;
  add({
    id: "solar",
    applicable: solarPossible || q.solar,
    alreadyDone: q.solar,
    investment: range(solarPossible ? solarInvest : 0),
    subsidy: 0,
    subsidyNote:
      region === "nederland"
        ? "Geen ISDE voor zonnepanelen. Salderen stopt op 1 januari 2027."
        : subsidyFor(region, q, "solar", solarPossible ? solarInvest : 0, g, true, currentLabel).note,
    annualSavingEur: round(q.solar ? 0 : solarSave),
    annualSavingKwh: round(q.solar ? yieldKwh : newYield),
    annualSavingFuel: 0,
    fuelUnit: "none",
    co2Kg: round((q.solar ? yieldKwh : newYield) * p.co2Electricity),
    paybackYears: solarPossible ? payback(solarInvest, solarSave) : null,
    labelEffect: L(region, "beperkte labelsprong, wel lagere factuur", "saut de label limité, facture plus basse"),
    verdict: q.solar ? "not_priority" : verdictFor(payback(solarInvest, solarSave), q.interest.solar, solarPossible, false, q.shading === "heavy" || q.orientation === "north"),
    pros: [L(region, "Direct lagere afname van het net", "Moins de prélèvement sur le réseau"), L(region, "Zichtbaar resultaat", "Résultat visible")],
    cons: [L(region, "Opbrengst hangt af van oriëntatie en schaduw", "Le rendement dépend de l'orientation et de l'ombrage"), region === "nederland" ? "Na salderen is teruglevering minder waard" : L(region, "Injectie wordt laag vergoed", "L'injection est peu rémunérée")],
    watchouts: q.shading === "heavy" ? [L(region, "Zware schaduw: eerst een dakcheck, geen standaardinstallatie.", "Ombrage important: vérifiez d'abord la toiture, pas d'installation standard.")] : [],
  });

  const existingYield = q.solar ? yieldKwh : solarPossible ? newYield : 0;
  const exportKwh = q.injectionKwh || q.meter?.annualExportKwh || existingYield * (1 - p.selfConsumption);
  const batteryPossible = !q.battery && q.solar && existingYield > 1500;
  const batteryKwh = 5;
  const batteryInvest = 900 + batteryKwh * 580;
  const extraSelf = Math.min(exportKwh * 0.55, batteryKwh * 220) * 0.9;
  const spread = p.electricity - p.injection + (region === "nederland" ? p.terugleverkosten : 0);
  const batteryEnergySave = extraSelf * spread;
  const batteryCapacitySave = region === "vlaanderen" ? Math.min(capacityCost * 0.28, 140) : 0;
  const batterySave = batteryPossible ? batteryEnergySave + batteryCapacitySave : 0;
  const batteryPayback = payback(batteryInvest, batterySave);
  const batteryHonest = batteryPayback === null || batteryPayback > 15;
  add({
    id: "battery",
    applicable: batteryPossible || q.battery,
    alreadyDone: q.battery,
    investment: range(batteryPossible ? batteryInvest : 0),
    subsidy: 0,
    subsidyNote:
      region === "nederland"
        ? "Geen landelijke aankooppremie voor een thuisbatterij in deze raming."
        : subsidyFor(region, q, "battery", batteryPossible ? batteryInvest : 0, g, true, currentLabel).note,
    annualSavingEur: round(batterySave),
    annualSavingKwh: round(extraSelf),
    annualSavingFuel: 0,
    fuelUnit: "none",
    co2Kg: round(extraSelf * p.co2Electricity * 0.3),
    paybackYears: batteryPayback,
    labelEffect: L(region, "geen directe labelsprong", "pas de saut de label direct"),
    verdict: q.battery || !batteryPossible ? "not_priority" : batteryHonest ? "not_priority" : batteryPayback !== null && batteryPayback <= 12 && q.interest.battery >= 4 ? "consider" : "not_priority",
    pros: [
      L(region, "Hoger zelfverbruik van zonnestroom", "Autoconsommation plus élevée"),
      region === "vlaanderen"
        ? "Kan de maandpiek voor het capaciteitstarief dempen"
        : L(region, "Interessant bij lage terugleververgoeding", "Intéressant si l'injection est peu rémunérée"),
    ],
    cons: [L(region, "Terugverdientijd vaak langer dan 12 jaar", "Retour souvent supérieur à 12 ans"), L(region, "Capaciteit en omvormer moeten bij het verbruik passen", "La capacité et l'onduleur doivent correspondre à la consommation")],
    watchouts: batteryHonest
      ? [L(region, "Op de energieprijs alleen is een batterij hier vaak niet rendabel. Reken eerst zelfverbruik, piek en contract door.", "Sur le seul prix de l'énergie, une batterie est souvent peu rentable ici. Calculez d'abord l'autoconsommation, la pointe et le contrat.")]
      : !batteryPossible
        ? [L(region, "Een thuisbatterij is pas zinvol als er zonnepanelen liggen of tegelijk worden geplaatst.", "Une batterie n'a de sens que si des panneaux sont déjà présents ou posés en même temps.")]
        : [],
  });

  const chargerPossible = q.charger !== "yes";
  add({
    id: "charger",
    applicable: chargerPossible && (q.ev === "yes" || q.ev === "planned" || q.interest.charger >= 4),
    alreadyDone: q.charger === "yes",
    investment: range(1900),
    subsidy: 0,
    subsidyNote:
      region === "nederland"
        ? "Geen landelijke premie voor een laadpaal in deze raming."
        : subsidyFor(region, q, "charger", 1900, g, true, currentLabel).note,
    annualSavingEur: 0,
    annualSavingKwh: 0,
    annualSavingFuel: 0,
    fuelUnit: "none",
    co2Kg: 0,
    paybackYears: null,
    labelEffect: L(region, "geen labelsprong", "pas de saut de label"),
    verdict: q.ev === "yes" || q.ev === "planned" ? "consider" : "not_priority",
    pros: [L(region, "Veilig en sneller laden dan een stopcontact", "Charge plus sûre et plus rapide qu'une prise"), L(region, "Kan slim laden op zon of daluren", "Peut charger sur le solaire ou en heures creuses")],
    cons: [L(region, "Geen directe besparing op de woningfactuur", "Pas d'économie directe sur la facture du logement"), region === "vlaanderen" ? "Snelladen kan de piek en het capaciteitstarief verhogen" : L(region, "Vraagt soms een verzwaring", "Peut demander un renforcement")],
    watchouts: [L(region, "Laat de laadpaal sturen op beschikbare zonnestroom of daluren.", "Pilotez la borne sur le solaire disponible ou les heures creuses.")],
  });

  if (region !== "nederland") {
    const boilerNeeded = q.hotWater !== "heatpump_boiler" && q.hotWater !== "solar";
    const boilerInvest = 4200;
    const boilerSave = boilerNeeded ? Math.max(80, actualElec * 0.04 * p.electricity) : 0;
    const boilerSubsidy = subsidyFor(region, q, "hp_boiler", boilerInvest, g, true, currentLabel);
    add({
      id: "hp_boiler",
      applicable: boilerNeeded,
      alreadyDone: q.hotWater === "heatpump_boiler",
      investment: range(boilerNeeded ? boilerInvest : 0),
      subsidy: boilerNeeded ? boilerSubsidy.amount : 0,
      subsidyNote: boilerSubsidy.note,
      annualSavingEur: round(boilerSave),
      annualSavingKwh: round(boilerNeeded ? 700 : 0),
      annualSavingFuel: 0,
      fuelUnit: "none",
      co2Kg: round(boilerNeeded ? 180 : 0),
      paybackYears: payback(boilerInvest - boilerSubsidy.amount, boilerSave),
      labelEffect: L(region, "beperkte labelsprong, lager verbruik voor warm water", "saut de label limité, eau chaude plus sobre"),
      verdict: boilerNeeded ? "consider" : "not_priority",
      pros: [L(region, "Warm water met minder stroom of gas", "Eau chaude avec moins d'électricité ou de gaz")],
      cons: [L(region, "Vraagt een geschikte opstelplaats", "Demande un emplacement adapté")],
      watchouts: [L(region, "Een warmtepompboiler is geen vervanging van een slechte schil.", "Un boiler thermodynamique ne remplace pas une enveloppe faible.")],
    });
  }

  for (const m of measures) {
    if (m.id === "roof" || m.id === "walls" || m.id === "floor" || m.id === "windows" || (region === "wallonie" && m.id === "ventilation")) {
      const sub = subsidyFor(region, q, m.id, m.investment.mid, g, true, currentLabel);
      m.subsidy = m.applicable ? sub.amount : 0;
      m.subsidyNote = sub.note;
      m.paybackYears = payback(m.investment.mid - m.subsidy, m.annualSavingEur);
      if (m.id !== "ventilation") {
        m.verdict = verdictFor(m.paybackYears, m.id === "windows" ? q.interest.windows : q.interest.insulation, m.applicable, m.alreadyDone, false);
      }
    }
  }

  let scenarios = buildScenarios(region, q, measures, currentScore, currentLabel);
  if (region === "wallonie") {
    const needed = requiredWalloonLabel(currentLabel);
    scenarios = scenarios.map((scenario) => {
      const jumpOk = needed ? labelAtLeast(scenario.labelTo, needed) : false;
      if (jumpOk) return scenario;
      return {
        ...scenario,
        subsidy: 0,
        netInvestment: scenario.investment,
        paybackYears: payback(scenario.investment.mid, scenario.annualSavingEur),
      };
    });
  }
  const recommended = pickScenario(q, scenarios, region);
  const rec = scenarios.find((s) => s.id === recommended) ?? scenarios[1];

  const components = buildComponents(region, q, env);
  const sustainabilityScore = sustainability(q, env, currentScore, region);

  const subsidies = subsidyOverview(region, q, rec, currentLabel);
  const eligibleWorks = measures
    .filter((m) => {
      if (!m.applicable || !rec.measures.includes(m.id)) return false;
      if (region === "wallonie") return walloonEligibleMeasure(m.id);
      if (region === "vlaanderen") return m.id !== "battery" && m.id !== "ventilation" && m.id !== "charger";
      return false;
    })
    .reduce((sum, m) => sum + m.investment.mid, 0);
  const financing = financingOverview(region, q, rec, currentLabel, eligibleWorks);

  const obligation =
    region === "vlaanderen"
      ? currentLabel === "E" || currentLabel === "F" || currentLabel === "G" || q.ownership === "buyer" || q.ownership === "future_buyer"
        ? `Renovatieplicht bij aankoop van label E of F: binnen 6 jaar naar label D of beter. Huidige schatting: ${currentLabel}. ${q.deedDate ? `Akte: ${q.deedDate}.` : "Akte datum niet ingevuld."} Mijn VerbouwBegeleiding via het Energiehuis geeft gratis advies.`
        : "Renovatieplicht bij aankoop van label E of F: binnen 6 jaar naar label D of beter. Mijn VerbouwBegeleiding via het Energiehuis geeft gratis advies."
      : null;

  const honestWarnings = measures.flatMap((m) => m.watchouts).filter(Boolean);
  if (q.quoteNotes.trim()) {
    honestWarnings.push(
      region === "wallonie"
        ? "Un devis existant est mentionné. Comparez-le aux fourchettes de ce conseil avant de signer."
        : "Er is een bestaande offerte vermeld. Leg die naast de bandbreedtes in dit advies voordat u tekent.",
    );
  }
  const profileNotes =
    region === "vlaanderen" ? flemishProfileNotes(q) : region === "wallonie" ? walloonProfileNotes(q, currentLabel) : [];
  const criticalWarnings = region === "wallonie" ? [WA_CRITICAL_WARNING] : [];
  if (region === "wallonie") {
    const needed = requiredWalloonLabel(currentLabel);
    if (needed && !labelAtLeast(rec.labelTo, needed)) {
      criticalWarnings.push(
        `Le scénario conseillé atteint ${rec.labelTo}. Le régime exige au minimum le label ${needed} après travaux. La réduction n'est donc pas retenue tant que ce saut n'est pas atteint.`,
      );
    }
  }

  return {
    region,
    verifiedOn: verifiedOn(region),
    prices: p,
    resolved: env,
    currentScore,
    currentLabel,
    targetLabel: rec.labelTo,
    labelSystem: region === "vlaanderen" ? "EPC-schatting kWh/m²·jaar" : region === "wallonie" ? "Estimation PEB" : "Energielabel-schatting",
    sustainabilityScore,
    modeledElectricityKwh: round(modeledElec),
    modeledFuel: round(heat / heatingEfficiency(q.heating) / (q.fuelUnit === "liter" ? 10 : 9.77)),
    actualElectricityKwh: round(actualElec),
    actualFuel: round(actualFuel),
    fuelUnit: q.fuelUnit,
    annualEnergyCost: round(annualEnergyCost),
    peakKw,
    capacityCost,
    solarYieldKwh: round(yieldKwh),
    components,
    measures,
    scenarios,
    recommendedScenarioId: recommended,
    subsidies,
    financing,
    obligation,
    sensitivity: {
      pricesUp20Saving: round(rec.annualSavingEur * 1.2),
      pricesDown20Saving: round(rec.annualSavingEur * 0.8),
      investmentLow: rec.investment.low,
      investmentHigh: rec.investment.high,
    },
    assumptions: [
      { label: region === "wallonie" ? "Prix électricité" : "Stroomprijs", value: region === "wallonie" ? `${p.electricity.toFixed(2).replace(".", ",")} € / kWh` : `€ ${p.electricity.toFixed(2)} / kWh` },
      { label: region === "wallonie" ? "Injection" : "Injectie / teruglevering", value: region === "wallonie" ? `${p.injection.toFixed(3).replace(".", ",")} € / kWh` : `€ ${p.injection.toFixed(3)} / kWh` },
      { label: region === "wallonie" ? "Combustible" : "Brandstof", value: q.fuelUnit === "liter" ? (region === "wallonie" ? `${p.oil.toFixed(2).replace(".", ",")} € / litre` : `€ ${p.oil.toFixed(2)} / liter`) : `€ ${p.gas.toFixed(2)} / m³` },
      { label: region === "wallonie" ? "Autoconsommation" : "Zelfverbruik zon", value: `${Math.round(p.selfConsumption * 100)}%` },
      { label: region === "wallonie" ? "Fourchette d'investissement" : "Investeringsband", value: "± 15%" },
      { label: region === "wallonie" ? "Date de vérification" : "Peildatum regels", value: verifiedOn(region) },
    ],
    honestWarnings,
    profileNotes,
    criticalWarnings,
    sequence:
      region === "wallonie"
        ? ["D'abord l'enveloppe: toiture, murs, sol, vitrage.", "Ensuite ventilation et étanchéité.", "Puis chauffage et eau chaude.", "Enfin solaire, batterie et borne, seulement si le profil de consommation le justifie."]
        : ["Eerst de schil: dak, muren, vloer, glas.", "Daarna ventilatie en luchtdichtheid.", "Vervolgens verwarming en warm water.", "Pas daarna zon, batterij en laadpaal, en alleen als het verbruiksprofiel dat draagt."],
  };
}

function subsidyFor(
  region: RegionId,
  q: Questionnaire,
  id: MeasureId,
  investment: number,
  g: ReturnType<typeof geometry>,
  combo: boolean,
  currentLabel = "",
): { amount: number; note: string } {
  if (region === "vlaanderen") return vlSubsidy(q, id, investment, g.roofArea);
  if (region === "nederland") return nlSubsidy(id, q, g, combo);
  return waSubsidy(q, id, investment, currentLabel);
}

function measureShell(
  region: RegionId,
  q: Questionnaire,
  id: MeasureId,
  applicable: boolean,
  alreadyDone: boolean,
  invest: number,
  saveFuelKwh: number,
  p: ReturnType<typeof prices>,
  detail: string,
): MeasureResult {
  const fuelPricePerKwh = q.fuelUnit === "liter" ? p.oil / 10 : q.fuelUnit === "kwh" ? p.electricity : p.gas / 9.77;
  const saving = applicable ? saveFuelKwh * heatingEfficiency(q.heating) * fuelPricePerKwh * 0.92 : 0;
  const fuelSave = q.fuelUnit === "liter" ? saveFuelKwh / 10 : q.fuelUnit === "m3" ? saveFuelKwh / 9.77 : saveFuelKwh;
  return {
    id,
    applicable,
    alreadyDone,
    investment: range(invest),
    subsidy: 0,
    subsidyNote: "",
    annualSavingEur: round(saving),
    annualSavingKwh: 0,
    annualSavingFuel: round(applicable ? fuelSave : 0),
    fuelUnit: q.fuelUnit,
    co2Kg: round(applicable ? fuelSave * (q.fuelUnit === "liter" ? p.co2Oil : p.co2Gas) : 0),
    paybackYears: payback(invest, saving),
    labelEffect: detail,
    verdict: "consider",
    pros: [detail, L(region, "Comfortwinst in winter", "Gain de confort en hiver")],
    cons: [L(region, "Werken in bewoonde staat", "Travaux en site occupé"), L(region, "Prijs hangt af van bereikbaarheid", "Le prix dépend de l'accessibilité")],
    watchouts: [],
  };
}

function buildScenarios(
  region: RegionId,
  q: Questionnaire,
  measures: MeasureResult[],
  currentScore: number,
  currentLabel: string,
): ScenarioResult[] {
  const byId = Object.fromEntries(measures.map((m) => [m.id, m])) as Record<MeasureId, MeasureResult>;
  const envelopeAll = (["roof", "walls", "floor", "windows"] as MeasureId[]).filter((id) => byId[id].applicable);
  const envelope = envelopeAll.filter((id) => byId[id].annualSavingEur >= 150);
  const entryMeasures = envelope.slice(0, 2);
  if (entryMeasures.length === 0 && byId.battery.applicable && byId.battery.verdict !== "not_priority") entryMeasures.push("battery");
  if (entryMeasures.length === 0 && byId.hybrid.applicable) entryMeasures.push("hybrid");
  if (entryMeasures.length === 0 && byId.solar.applicable && !byId.solar.alreadyDone) entryMeasures.push("solar");
  const comfortMeasures = [...envelopeAll];
  if (byId.ventilation.applicable) comfortMeasures.push("ventilation");
  if (byId.hybrid.applicable) comfortMeasures.push("hybrid");
  else if (byId.heatpump.applicable && byId.heatpump.verdict !== "not_priority") comfortMeasures.push("heatpump");
  if (region !== "nederland" && byId.hp_boiler?.applicable) comfortMeasures.push("hp_boiler");
  if (byId.solar.applicable && !byId.solar.alreadyDone) comfortMeasures.push("solar");
  const futureMeasures = [...envelopeAll];
  if (byId.ventilation.applicable) futureMeasures.push("ventilation");
  if (byId.heatpump.applicable) futureMeasures.push("heatpump");
  if (region !== "nederland" && byId.hp_boiler?.applicable) futureMeasures.push("hp_boiler");
  if (byId.solar.applicable && !byId.solar.alreadyDone) futureMeasures.push("solar");
  if (byId.battery.applicable && !byId.battery.alreadyDone && byId.battery.verdict !== "not_priority") futureMeasures.push("battery");
  if (byId.charger.applicable) futureMeasures.push("charger");

  const names =
    region === "wallonie"
      ? { entry: "Essentiel", comfort: "Confort", future: "Vision 2030" }
      : { entry: "Instap", comfort: "Comfort", future: "Toekomstklaar" };

  const make = (id: ScenarioResult["id"], ids: MeasureId[]): ScenarioResult => {
    const unique = [...new Set(ids)];
    const investmentMid = unique.reduce((s, mid) => s + byId[mid].investment.mid, 0);
    const subsidy = unique.reduce((s, mid) => s + byId[mid].subsidy, 0);
    const rawSaving = unique.reduce((s, mid) => s + byId[mid].annualSavingEur, 0) * (unique.length >= 3 ? 0.82 : 1);
    const saving = Math.min(rawSaving, Math.max(0, (q.electricityKwh * 0.32 + q.fuelAmount * (q.fuelUnit === "liter" ? 1.08 : 1.2)) * 0.65));
    const fuel = unique.reduce((s, mid) => s + byId[mid].annualSavingFuel, 0) * 0.9;
    const kwh = unique.reduce((s, mid) => s + byId[mid].annualSavingKwh, 0);
    const co2 = unique.reduce((s, mid) => s + byId[mid].co2Kg, 0) * 0.9;
    const jump = id === "entry" ? 0.22 : id === "comfort" ? 0.42 : 0.58;
    const scoreTo = round(Math.max(region === "vlaanderen" ? 40 : 20, currentScore * (1 - jump)));
    return {
      id,
      name: names[id],
      measures: unique,
      investment: range(investmentMid),
      subsidy: round(subsidy),
      netInvestment: range(Math.max(0, investmentMid - subsidy)),
      annualSavingEur: round(saving),
      annualSavingKwh: round(kwh),
      annualSavingFuel: round(fuel),
      co2Kg: round(co2),
      paybackYears: payback(Math.max(0, investmentMid - subsidy), saving),
      labelFrom: currentLabel,
      labelTo: labelFor(region, scoreTo),
      scoreFrom: currentScore,
      scoreTo,
    };
  };

  return [make("entry", entryMeasures), make("comfort", comfortMeasures), make("future", futureMeasures)];
}

function pickScenario(q: Questionnaire, scenarios: ScenarioResult[], region: RegionId): ScenarioResult["id"] {
  const budgetCap = { lt10: 10000, "10_25": 25000, "25_50": 50000, "50_80": 80000, gt80: 140000, unknown: 40000 }[q.budget];
  const affordable = [...scenarios].reverse().find((s) => s.investment.mid <= budgetCap * 1.05);
  const sensible = scenarios.filter((s) => s.investment.mid <= budgetCap * 1.15 && (s.paybackYears === null || s.paybackYears <= 25));
  if (q.priorities.obligation >= 4 && scenarios.some((s) => s.id === "comfort")) return "comfort";
  if (q.priorities.independence >= 4 && sensible.some((s) => s.id === "future")) return "future";
  if (q.priorities.comfort >= 4 && sensible.some((s) => s.id === "comfort")) return "comfort";
  if (region !== "nederland" && q.priorities.comfort >= 4) {
    const comfort = scenarios.find((s) => s.id === "comfort");
    if (comfort && comfort.investment.mid <= budgetCap * 1.15) return "comfort";
  }
  return sensible.at(-1)?.id ?? affordable?.id ?? "entry";
}

function buildComponents(region: RegionId, q: Questionnaire, env: ReturnType<typeof resolveEnvelope>): ComponentStatus[] {
  const nl = region !== "wallonie";
  return [
    { id: "roof", label: nl ? "Dak" : "Toiture", status: trafficForInsulation(env.roof), detail: env.roof, estimated: env.roofEstimated },
    { id: "walls", label: nl ? "Muren" : "Murs", status: trafficForInsulation(env.walls), detail: env.walls, estimated: env.wallsEstimated },
    { id: "floor", label: nl ? "Vloer" : "Sol", detail: env.floor, status: trafficForInsulation(env.floor), estimated: env.floorEstimated },
    { id: "glazing", label: nl ? "Glas" : "Vitrage", status: trafficForGlass(env.glazing), detail: env.glazing, estimated: env.glazingEstimated },
    {
      id: "heating",
      label: nl ? "Verwarming" : "Chauffage",
      status: q.heating === "heatpump_air" || q.heating === "heatpump_ground" || q.heating === "hybrid" ? "green" : q.heating === "gas_condensing" ? "orange" : "red",
      detail: q.heating,
      estimated: false,
    },
    {
      id: "ventilation",
      label: nl ? "Ventilatie" : "Ventilation",
      status: q.ventilation === "balanced_d" ? "green" : q.ventilation === "mechanical_c" ? "orange" : "red",
      detail: q.ventilation,
      estimated: q.ventilation === "unknown",
    },
    {
      id: "solar",
      label: nl ? "Zonnepanelen" : "Photovoltaïque",
      status: q.solar ? "green" : q.orientation === "north" || q.shading === "heavy" ? "orange" : "orange",
      detail: q.solar ? `${q.solarKwp} kWp` : nl ? "Niet aanwezig" : "Absent",
      estimated: false,
    },
  ];
}

function sustainability(q: Questionnaire, env: ReturnType<typeof resolveEnvelope>, score: number, region: RegionId): number {
  const comfortPenalty = (q.comfort.drafts + q.comfort.coldFloors + q.comfort.moisture + q.comfort.overheating - 8) * 1.5;
  const envelopeBonus =
    (env.roof === "good" || env.roof === "excellent" ? 8 : 0) +
    (env.walls === "good" || env.walls === "excellent" ? 8 : 0) +
    (env.glazing === "hr" || env.glazing === "triple" ? 6 : 0);
  const techBonus = (q.solar ? 6 : 0) + (q.heating.startsWith("heatpump") ? 8 : 0) + (q.ventilation === "balanced_d" ? 4 : 0);
  const labelPart = region === "nederland" ? clamp(100 - score / 4.6, 15, 82) : clamp(100 - score / 7.4, 15, 82);
  return round(clamp(labelPart + envelopeBonus * 0.6 + techBonus - Math.max(0, comfortPenalty), 18, 90));
}

function subsidyOverview(region: RegionId, q: Questionnaire, scenario: ScenarioResult, currentLabel: string): SubsidyLine[] {
  if (region === "vlaanderen") {
    const cat = resolveFlemishCategory(q, 2027).category;
    return [
      { name: "Mijn VerbouwPremie", amount: scenario.subsidy, detail: `Indicatie voor categorie ${cat ?? "onbekend"}, grenzen 2027, factuur excl. btw. Categorie 1 en 2: sinds 1 maart 2026 geen isolatie- of glaspremie meer, enkel warmtepomp en warmtepompboiler tot en met 31 december 2027.` },
      { name: "Thuisbatterijpremie", amount: 0, detail: "Gestopt. Het loket is definitief dicht sinds 1 juli 2026. Een thuisbatterij valt niet onder Mijn VerbouwLening. Alleen 6% btw mogelijk bij een woning ouder dan 10 jaar." },
      { name: "Zonnepanelenpremie", amount: 0, detail: "Geen premie. Mijn VerbouwLening kan wel voor categorie 2 tot 4, onder voorwaarden." },
      { name: "Zonneboilerpremie", amount: 0, detail: "Gestopt op 30 juni 2025." },
      { name: "Mijn EPC-labelpremie", amount: 0, detail: "Gestopt voor nieuwe trajecten sinds 1 juli 2026." },
      { name: "Federale laadpaalvermindering", amount: 0, detail: "Afgeschaft." },
      { name: "Onroerende voorheffing en registratierecht", amount: 0, detail: "De vermindering voor energiezuinige gebouwen en het verlaagd registratierecht IER zijn afgeschaft." },
      { name: "Renovatieplicht", amount: null, detail: "Bij aankoop van label E of F: binnen 6 jaar naar label D of beter. Dit advies is geen EPC." },
    ];
  }
  if (region === "nederland") {
    return [
      { name: "ISDE", amount: scenario.subsidy, detail: "Indicatie op basis van de bedragen 2027. Aanvragen kan weer vanaf 5 januari 2027. Isolatie verdubbelt bij een tweede maatregel." },
      { name: "Salderen", amount: null, detail: "Salderen stopt op 1 januari 2027. Daarna geldt een terugleververgoeding van minimaal 50% van het kale tarief tot 2030, en terugleverkosten horen op de factuur." },
    ];
  }
  const cat = walloonCategory(q);
  const check = walloonEligibility(q, currentLabel);
  return [
    { name: "Rénopack", amount: scenario.subsidy, detail: `Depuis le 1er octobre 2026, plus de prime séparée. Catégorie ${cat}. Réduction du montant à rembourser uniquement si le projet est éligible et atteint le saut de label. ${check.eligibleProject ? "Profil actuellement éligible sous réserve du contrat de crédit." : check.reasons.join(" ")}` },
    { name: "Rénoprêt", amount: null, detail: "Pour la catégorie C4, les bailleurs et les copropriétés: prêt à taux préférentiel, sans réduction. Le taux exact est confirmé à la demande." },
    { name: "MEBAR", amount: null, detail: "Via le CPAS, pour les revenus jusqu'au revenu d'intégration + 30%: jusqu'à 2.000 € ou 4.000 € pour isolation, châssis ou pompe à chaleur." },
    { name: "Anciennes primes", amount: null, detail: "Régime transitoire uniquement si un devis ou bon de commande a été signé au plus tard le 13 février 2025. Demande possible jusqu'au 30 septembre 2027." },
  ];
}

function financingOverview(region: RegionId, q: Questionnaire, scenario: ScenarioResult, currentLabel: string, eligibleWorks = 0): SubsidyLine[] {
  if (region === "vlaanderen") {
    const loan = flemishLoan(q, eligibleWorks, scenario.subsidy);
    return [{ name: "Mijn VerbouwLening", amount: loan.eligible ? loan.amount : 0, detail: loan.detail }];
  }
  if (region === "nederland") {
    return [
      { name: "Nationaal Warmtefonds", amount: null, detail: "Energiebespaarlening van € 1.000 tot € 29.000. Bij een verzamelinkomen onder € 60.000 mogelijk 0% rente. Anders circa 4,16% tot 4,57% afhankelijk van de looptijd (peildatum 28 december 2026)." },
    ];
  }
  const loan = walloonLoan(q, eligibleWorks);
  const check = walloonEligibility(q, currentLabel);
  const needed = requiredWalloonLabel(currentLabel);
  const jumpOk = needed ? labelAtLeast(scenario.labelTo, needed) : false;
  const open = check.eligibleProject && jumpOk;
  return [
    {
      name: "Rénopack / Rénoprêt",
      amount: open ? loan.amount : 0,
      detail: `${loan.detail} Photovoltaïque, batterie et borne restent hors réduction. Un audit logement de moins d'un an est en principe requis.${open ? "" : " Le prêt n'est pas retenu tant que le saut de label ou les autres conditions ne sont pas atteints."}`,
    },
  ];
}
