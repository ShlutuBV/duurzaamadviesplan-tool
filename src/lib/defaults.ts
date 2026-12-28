import type {
  ConstructionPeriod,
  Glazing,
  InsulationLevel,
  Questionnaire,
  RegionId,
} from "./types";

export const PERIOD_DEFAULTS: Record<
  ConstructionPeriod,
  { roof: InsulationLevel; walls: InsulationLevel; floor: InsulationLevel; glazing: Glazing }
> = {
  before_1945: { roof: "poor", walls: "none", floor: "none", glazing: "single" },
  "1946_1970": { roof: "poor", walls: "none", floor: "none", glazing: "double" },
  "1971_1990": { roof: "moderate", walls: "poor", floor: "poor", glazing: "double" },
  "1991_2005": { roof: "good", walls: "moderate", floor: "moderate", glazing: "double" },
  "2006_2014": { roof: "good", walls: "good", floor: "good", glazing: "hr" },
  "2015_plus": { roof: "excellent", walls: "excellent", floor: "good", glazing: "hr" },
};

export function emptyQuestionnaire(region: RegionId): Questionnaire {
  return {
    propertyType: "terraced",
    constructionPeriod: "1971_1990",
    floorAreaM2: region === "nederland" ? 120 : 140,
    roofType: "pitched",
    orientation: "south",
    shading: "light",
    postcode: "",
    municipality: "",
    ownership: "owner",
    deedDate: "",
    householdSize: 3,
    currentLabel: "unknown",
    roof: "unknown",
    walls: "unknown",
    floor: "unknown",
    glazing: "unknown",
    windowAge: "unknown",
    comfort: { drafts: 3, coldFloors: 3, overheating: 2, moisture: 2, noise: 2 },
    heating: region === "wallonie" ? "oil" : "gas_condensing",
    boilerAge: "5_15",
    hotWater: "combi",
    ventilation: "natural",
    airco: false,
    solar: false,
    solarKwp: 0,
    solarYear: null,
    solarOrientation: "south",
    battery: false,
    batteryKwh: 0,
    ev: "no",
    charger: "no",
    smartMeter: true,
    ems: false,
    electricityKwh: 3500,
    fuelAmount: region === "wallonie" ? 2200 : 1600,
    fuelUnit: region === "wallonie" ? "liter" : "m3",
    injectionKwh: 0,
    contract: "variable",
    tariff: region === "vlaanderen" ? "capacity" : region === "wallonie" ? "dual" : "single",
    terugleverkosten: region === "nederland" ? 0.08 : null,
    peakKw: null,
    meter: null,
    quoteNotes: "",
    priorities: { bill: 4, comfort: 4, independence: 3, value: 3, obligation: 3, co2: 3, ev: 2 },
    interest: { solar: 4, battery: 3, heatpump: 3, insulation: 4, windows: 3, charger: 2, ventilation: 3 },
    planRoof: false,
    planBoiler: false,
    planWindows: false,
    planExtension: false,
    planHorizonYears: 5,
    budget: "25_50",
    payback: "medium",
    financing: false,
    income: "unknown",
  };
}

export function resolveEnvelope(q: Questionnaire) {
  const defaults = PERIOD_DEFAULTS[q.constructionPeriod];
  return {
    roof: q.roof === "unknown" ? defaults.roof : q.roof,
    walls: q.walls === "unknown" ? defaults.walls : q.walls,
    floor: q.floor === "unknown" ? defaults.floor : q.floor,
    glazing: q.glazing === "unknown" ? defaults.glazing : q.glazing,
    roofEstimated: q.roof === "unknown",
    wallsEstimated: q.walls === "unknown",
    floorEstimated: q.floor === "unknown",
    glazingEstimated: q.glazing === "unknown",
  };
}
