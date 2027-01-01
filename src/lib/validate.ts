import { emptyQuestionnaire } from "./defaults";
import { isRegionId } from "./regions";
import type { FollowUpAnswer, FollowUpQuestion, Questionnaire, RegionId } from "./types";

function num(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function str(value: unknown, max = 200): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

export function parseRegion(value: unknown): RegionId | null {
  return typeof value === "string" && isRegionId(value) ? value : null;
}

export function sanitizeQuestionnaire(region: RegionId, input: unknown): Questionnaire {
  const base = emptyQuestionnaire(region);
  const q = (input ?? {}) as Partial<Questionnaire>;
  return {
    ...base,
    ...q,
    floorAreaM2: num(q.floorAreaM2, base.floorAreaM2, 20, 800),
    householdSize: num(q.householdSize, base.householdSize, 1, 12),
    solarKwp: num(q.solarKwp, 0, 0, 40),
    batteryKwh: num(q.batteryKwh, 0, 0, 40),
    electricityKwh: num(q.electricityKwh, base.electricityKwh, 0, 40000),
    fuelAmount: num(q.fuelAmount, base.fuelAmount, 0, 20000),
    injectionKwh: num(q.injectionKwh, 0, 0, 40000),
    peakKw: q.peakKw == null ? null : num(q.peakKw, 0, 0, 40),
    terugleverkosten: q.terugleverkosten == null ? base.terugleverkosten : num(q.terugleverkosten, 0, 0, 1),
    postcode: str(q.postcode, 12),
    municipality: str(q.municipality, 80),
    deedDate: str(q.deedDate, 20),
    quoteNotes: str(q.quoteNotes, 1500),
    currentLabel: str(q.currentLabel, 12) || "unknown",
    comfort: { ...base.comfort, ...(q.comfort ?? {}) },
    priorities: { ...base.priorities, ...(q.priorities ?? {}) },
    interest: { ...base.interest, ...(q.interest ?? {}) },
    meter: q.meter ?? null,
    taxableIncome: q.taxableIncome == null || String(q.taxableIncome) === "" ? null : num(q.taxableIncome, 0, 0, 500000),
    householdComposition: q.householdComposition === "single" ? "single" : "couple",
    dependents: num(q.dependents, base.dependents, 0, 10),
    occupancyStatus:
      q.occupancyStatus === "private_landlord" || q.occupancyStatus === "social_landlord" ? q.occupancyStatus : "owner_occupier",
    secondProperty: Boolean(q.secondProperty),
    constructionYear: q.constructionYear == null ? null : num(q.constructionYear, 0, 1800, 2026) || null,
    gridConnectionYear: q.gridConnectionYear == null ? null : num(q.gridConnectionYear, 0, 1800, 2026) || null,
    permitOlderThan5Years: q.permitOlderThan5Years === "yes" || q.permitOlderThan5Years === "no" ? q.permitOlderThan5Years : "unknown",
    noGasArea: Boolean(q.noGasArea),
    asbestosRoof: Boolean(q.asbestosRoof),
    ecoMaterials: Boolean(q.ecoMaterials),
    rentalIncome: Boolean(q.rentalIncome),
    soleDwelling: q.soleDwelling !== false,
    frenchSpeakingWallonia: q.frenchSpeakingWallonia !== false,
    heatEmitters:
      q.heatEmitters === "radiators_high" || q.heatEmitters === "radiators_low" || q.heatEmitters === "floor" || q.heatEmitters === "air"
        ? q.heatEmitters
        : "unknown",
  };
}

export function sanitizeFollowUp(questions: unknown, answers: unknown): { questions: FollowUpQuestion[]; answers: FollowUpAnswer[] } {
  const qs = Array.isArray(questions) ? questions.slice(0, 5) : [];
  const as = Array.isArray(answers) ? answers.slice(0, 5) : [];
  return {
    questions: qs.map((item, index) => {
      const q = item as FollowUpQuestion;
      return {
        id: str(q?.id, 40) || `q${index + 1}`,
        prompt: str(q?.prompt, 300),
        help: str(q?.help, 300),
        kind: q?.kind === "choice" ? "choice" : "scale",
        options: Array.isArray(q?.options) ? q.options.slice(0, 6) : undefined,
      };
    }),
    answers: as.map((item) => {
      const a = item as FollowUpAnswer;
      return { id: str(a?.id, 40), value: str(a?.value, 80) };
    }),
  };
}
