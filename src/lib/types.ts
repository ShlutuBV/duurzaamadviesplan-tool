export type RegionId = "vlaanderen" | "nederland" | "wallonie";
export type Locale = "nl" | "fr";
export type ProductId = "full" | "battery" | "solar" | "heatpump" | "renovation";
export type HeatEmitters = "radiators_high" | "radiators_low" | "floor" | "air" | "unknown";

export type PropertyType = "detached" | "semi" | "corner" | "terraced" | "apartment";
export type ConstructionPeriod =
  | "before_1945"
  | "1946_1970"
  | "1971_1990"
  | "1991_2005"
  | "2006_2014"
  | "2015_plus";
export type RoofType = "pitched" | "flat" | "combined";
export type Orientation = "south" | "southwest" | "southeast" | "east" | "west" | "eastwest" | "north" | "unknown";
export type Shading = "none" | "light" | "heavy";
export type Ownership = "owner" | "buyer" | "future_buyer";
export type OccupancyStatus = "owner_occupier" | "private_landlord" | "social_landlord";
export type HouseholdComposition = "single" | "couple";
export type YesNoUnknown = "yes" | "no" | "unknown";
export type InsulationLevel = "none" | "poor" | "moderate" | "good" | "excellent" | "unknown";
export type Glazing = "single" | "double" | "hr" | "triple" | "unknown";
export type WindowAge = "lt5" | "5_15" | "gt15" | "unknown";
export type HeatingSystem =
  | "gas_condensing"
  | "gas_old"
  | "oil"
  | "heatpump_air"
  | "heatpump_ground"
  | "hybrid"
  | "electric"
  | "district"
  | "pellet"
  | "none";
export type BoilerAge = "lt5" | "5_15" | "15_25" | "gt25" | "unknown" | "na";
export type HotWater = "combi" | "separate" | "solar" | "electric" | "heatpump_boiler" | "unknown";
export type Ventilation = "natural" | "mechanical_c" | "balanced_d" | "unknown";
export type ContractType = "fixed" | "variable" | "dynamic";
export type TariffKind = "single" | "dual" | "capacity" | "prosumer" | "unknown";
export type IncomeBand = "unknown" | "low" | "midlow" | "midhigh" | "high";
export type BudgetBand = "lt10" | "10_25" | "25_50" | "50_80" | "gt80" | "unknown";
export type PaybackHorizon = "short" | "medium" | "long";
export type YesNoPlan = "yes" | "no" | "planned";
export type Verdict = "recommended" | "consider" | "not_priority";
export type Traffic = "red" | "orange" | "green";
export type MeasureId =
  | "roof"
  | "walls"
  | "floor"
  | "windows"
  | "ventilation"
  | "heatpump"
  | "hybrid"
  | "solar"
  | "battery"
  | "charger"
  | "hp_boiler";

export type Rating = 1 | 2 | 3 | 4 | 5;

export interface ComfortRatings {
  drafts: Rating;
  coldFloors: Rating;
  overheating: Rating;
  moisture: Rating;
  noise: Rating;
}

export interface PriorityRatings {
  bill: Rating;
  comfort: Rating;
  independence: Rating;
  value: Rating;
  obligation: Rating;
  co2: Rating;
  ev: Rating;
}

export interface InterestRatings {
  solar: Rating;
  battery: Rating;
  heatpump: Rating;
  insulation: Rating;
  windows: Rating;
  charger: Rating;
  ventilation: Rating;
}

export interface MeterSummary {
  source: "fluvius" | "p1" | "generic";
  annualImportKwh: number | null;
  annualExportKwh: number | null;
  peakKw: number | null;
  rows: number;
  note: string;
}

export interface Questionnaire {
  propertyType: PropertyType;
  constructionPeriod: ConstructionPeriod;
  floorAreaM2: number;
  roofType: RoofType;
  orientation: Orientation;
  shading: Shading;
  postcode: string;
  municipality: string;
  ownership: Ownership;
  deedDate: string;
  householdSize: number;
  currentLabel: string;
  roof: InsulationLevel;
  walls: InsulationLevel;
  floor: InsulationLevel;
  glazing: Glazing;
  windowAge: WindowAge;
  comfort: ComfortRatings;
  heating: HeatingSystem;
  boilerAge: BoilerAge;
  hotWater: HotWater;
  ventilation: Ventilation;
  airco: boolean;
  solar: boolean;
  solarKwp: number;
  solarYear: number | null;
  solarOrientation: Orientation;
  battery: boolean;
  batteryKwh: number;
  ev: YesNoPlan;
  charger: YesNoPlan;
  smartMeter: boolean;
  ems: boolean;
  electricityKwh: number;
  fuelAmount: number;
  fuelUnit: "m3" | "liter" | "kwh" | "none";
  injectionKwh: number;
  contract: ContractType;
  tariff: TariffKind;
  terugleverkosten: number | null;
  peakKw: number | null;
  meter: MeterSummary | null;
  quoteNotes: string;
  priorities: PriorityRatings;
  interest: InterestRatings;
  planRoof: boolean;
  planBoiler: boolean;
  planWindows: boolean;
  planExtension: boolean;
  planHorizonYears: number;
  budget: BudgetBand;
  payback: PaybackHorizon;
  financing: boolean;
  income: IncomeBand;
  taxableIncome: number | null;
  householdComposition: HouseholdComposition;
  dependents: number;
  occupancyStatus: OccupancyStatus;
  secondProperty: boolean;
  constructionYear: number | null;
  gridConnectionYear: number | null;
  permitOlderThan5Years: YesNoUnknown;
  noGasArea: boolean;
  asbestosRoof: boolean;
  ecoMaterials: boolean;
  rentalIncome: boolean;
  soleDwelling: boolean;
  frenchSpeakingWallonia: boolean;
  heatEmitters: HeatEmitters;
}

export interface FollowUpQuestion {
  id: string;
  prompt: string;
  help: string;
  kind: "scale" | "choice";
  options?: { value: string; label: string }[];
}

export interface FollowUpAnswer {
  id: string;
  value: string;
}

export interface Range {
  low: number;
  mid: number;
  high: number;
}

export interface MeasureResult {
  id: MeasureId;
  applicable: boolean;
  alreadyDone: boolean;
  investment: Range;
  subsidy: number;
  subsidyNote: string;
  annualSavingEur: number;
  annualSavingKwh: number;
  annualSavingFuel: number;
  fuelUnit: "m3" | "liter" | "kwh" | "none";
  co2Kg: number;
  paybackYears: number | null;
  labelEffect: string;
  verdict: Verdict;
  pros: string[];
  cons: string[];
  watchouts: string[];
}

export interface ScenarioResult {
  id: "entry" | "comfort" | "future";
  name: string;
  measures: MeasureId[];
  investment: Range;
  subsidy: number;
  netInvestment: Range;
  annualSavingEur: number;
  annualSavingKwh: number;
  annualSavingFuel: number;
  co2Kg: number;
  paybackYears: number | null;
  labelFrom: string;
  labelTo: string;
  scoreFrom: number;
  scoreTo: number;
}

export interface ComponentStatus {
  id: string;
  label: string;
  status: Traffic;
  detail: string;
  estimated: boolean;
}

export interface SubsidyLine {
  name: string;
  amount: number | null;
  detail: string;
}

export interface CalculationResult {
  region: RegionId;
  verifiedOn: string;
  prices: {
    electricity: number;
    injection: number;
    gas: number;
    oil: number;
    terugleverkosten: number;
    capacityEurPerKw: number;
    selfConsumption: number;
    co2Electricity: number;
    co2Gas: number;
    co2Oil: number;
  };
  resolved: {
    roof: InsulationLevel;
    walls: InsulationLevel;
    floor: InsulationLevel;
    glazing: Glazing;
    roofEstimated: boolean;
    wallsEstimated: boolean;
    floorEstimated: boolean;
    glazingEstimated: boolean;
  };
  currentScore: number;
  currentLabel: string;
  targetLabel: string;
  labelSystem: string;
  sustainabilityScore: number;
  modeledElectricityKwh: number;
  modeledFuel: number;
  actualElectricityKwh: number;
  actualFuel: number;
  fuelUnit: "m3" | "liter" | "kwh" | "none";
  annualEnergyCost: number;
  peakKw: number;
  capacityCost: number;
  solarYieldKwh: number;
  components: ComponentStatus[];
  measures: MeasureResult[];
  scenarios: ScenarioResult[];
  recommendedScenarioId: ScenarioResult["id"];
  subsidies: SubsidyLine[];
  financing: SubsidyLine[];
  obligation: string | null;
  sensitivity: {
    pricesUp20Saving: number;
    pricesDown20Saving: number;
    investmentLow: number;
    investmentHigh: number;
  };
  assumptions: { label: string; value: string }[];
  honestWarnings: string[];
  sequence: string[];
  profileNotes: string[];
  criticalWarnings: string[];
}

export interface Narrative {
  executiveSummary: string;
  situation: string;
  priorities: string;
  honestAdvice: string[];
  scenarios: string;
  products: Record<string, string>;
  roadmap: { year: string; title: string; detail: string }[];
  subsidies: string;
  assumptions: string;
  nextStep: string;
}

export interface CheckSection {
  title: string;
  body: string;
  items?: string[];
}

export interface CheckResult {
  product: Exclude<ProductId, "full">;
  headline: string;
  verdict: "recommended" | "consider" | "not_recommended";
  verdictTitle: string;
  verdictReason: string;
  dataSource: "meter" | "estimate" | "answers";
  metrics: { label: string; value: string }[];
  sections: CheckSection[];
  disclaimer: string;
}

export interface StoredReport {
  id: string;
  region: RegionId;
  createdAt: string;
  synthesisMode: "live" | "demo";
  product?: ProductId;
  questionnaire: Questionnaire;
  followUpQuestions: FollowUpQuestion[];
  followUpAnswers: FollowUpAnswer[];
  calculation: CalculationResult;
  narrative: Narrative;
  check?: CheckResult;
}
