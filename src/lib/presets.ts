import { emptyQuestionnaire } from "./defaults";
import type { Questionnaire, RegionId } from "./types";

export type PresetId = "renovation" | "solar";

export function presetQuestionnaire(region: RegionId, preset: PresetId): Questionnaire {
  const base = emptyQuestionnaire(region);
  if (preset === "renovation") {
    return {
      ...base,
      propertyType: region === "nederland" ? "corner" : "terraced",
      constructionPeriod: region === "nederland" ? "1946_1970" : "1971_1990",
      floorAreaM2: region === "nederland" ? 120 : 138,
      roofType: "pitched",
      orientation: "southwest",
      shading: "light",
      postcode: region === "vlaanderen" ? "9000" : region === "nederland" ? "3511" : "5000",
      municipality: region === "vlaanderen" ? "Gent" : region === "nederland" ? "Utrecht" : "Namur",
      ownership: "owner",
      deedDate: region === "vlaanderen" ? "2024-06-15" : "",
      householdSize: 4,
      currentLabel: "unknown",
      roof: "poor",
      walls: "none",
      floor: "none",
      glazing: "double",
      windowAge: "gt15",
      comfort: { drafts: 4, coldFloors: 4, overheating: 3, moisture: 3, noise: 3 },
      heating: region === "wallonie" ? "oil" : "gas_condensing",
      boilerAge: "15_25",
      hotWater: "combi",
      ventilation: "natural",
      electricityKwh: 3600,
      fuelAmount: region === "wallonie" ? 2400 : 1650,
      fuelUnit: region === "wallonie" ? "liter" : "m3",
      injectionKwh: 0,
      priorities: { bill: 5, comfort: 5, independence: 3, value: 4, obligation: region === "vlaanderen" ? 5 : 3, co2: 3, ev: 3 },
      interest: { solar: 4, battery: 2, heatpump: 3, insulation: 5, windows: 4, charger: 3, ventilation: 3 },
      planBoiler: true,
      planWindows: true,
      budget: "25_50",
      income: region === "wallonie" ? "midlow" : "midhigh",
    };
  }

  return {
    ...base,
    propertyType: "semi",
    constructionPeriod: "1991_2005",
    floorAreaM2: 145,
    roofType: "pitched",
    orientation: "south",
    shading: "none",
    postcode: region === "vlaanderen" ? "3000" : region === "nederland" ? "3511" : "4000",
    municipality: region === "vlaanderen" ? "Leuven" : region === "nederland" ? "Utrecht" : "Liège",
    ownership: "owner",
    householdSize: 3,
    roof: "good",
    walls: "moderate",
    floor: "moderate",
    glazing: "hr",
    windowAge: "5_15",
    comfort: { drafts: 2, coldFloors: 2, overheating: 3, moisture: 2, noise: 2 },
    heating: "gas_condensing",
    boilerAge: "5_15",
    solar: true,
    solarKwp: 5.2,
    solarYear: 2021,
    solarOrientation: "south",
    battery: false,
    electricityKwh: 4100,
    fuelAmount: region === "wallonie" ? 1600 : 1250,
    fuelUnit: region === "wallonie" ? "liter" : "m3",
    injectionKwh: 2900,
    contract: region === "nederland" ? "dynamic" : "variable",
    tariff: region === "vlaanderen" ? "capacity" : region === "wallonie" ? "prosumer" : "single",
    peakKw: region === "vlaanderen" ? 4.8 : null,
    priorities: { bill: 5, comfort: 3, independence: 5, value: 3, obligation: 2, co2: 4, ev: 4 },
    interest: { solar: 3, battery: 5, heatpump: 3, insulation: 3, windows: 2, charger: 4, ventilation: 2 },
    ev: "planned",
    charger: "planned",
    budget: "10_25",
    income: "high",
    quoteNotes:
      region === "wallonie"
        ? "Devis batterie 5 kWh reçu, sans analyse du tarif prosumer."
        : "Offerte thuisbatterij 5 kWh ontvangen, zonder piekanalyse.",
  };
}
