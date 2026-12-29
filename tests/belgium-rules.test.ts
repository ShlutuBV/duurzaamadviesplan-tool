import assert from "node:assert/strict";
import test from "node:test";
import { calculate } from "../src/lib/calc/engine";
import { presetQuestionnaire } from "../src/lib/presets";
import {
  flemishCategoryFromIncome,
  flemishIncomeLimit,
  flemishPremium,
  resolveFlemishCategory,
  walloonCategory,
  walloonReductionRate,
  walloonReferenceIncome,
} from "../src/lib/rules/belgium";
import { emptyQuestionnaire } from "../src/lib/defaults";

test("Flemish 2027 income limits and extra dependents", () => {
  const q = { ...emptyQuestionnaire("vlaanderen"), householdComposition: "single" as const, dependents: 0, taxableIncome: 25870 };
  assert.equal(flemishIncomeLimit(4, q, 2027), 25870);
  assert.equal(flemishCategoryFromIncome(q, 2027), 4);
  assert.equal(flemishCategoryFromIncome({ ...q, taxableIncome: 25871 }, 2027), 3);
  const couple = { ...q, householdComposition: "couple" as const, dependents: 2, taxableIncome: 38790 + 2 * 4620 };
  assert.equal(flemishIncomeLimit(4, couple, 2027), 38790 + 9240);
  assert.equal(flemishCategoryFromIncome(couple, 2027), 4);
});

test("second property and landlord status override Flemish category", () => {
  const base = { ...emptyQuestionnaire("vlaanderen"), taxableIncome: 20000, householdComposition: "single" as const, dependents: 0 };
  assert.equal(resolveFlemishCategory({ ...base, secondProperty: true }, 2027).category, 1);
  assert.equal(resolveFlemishCategory({ ...base, occupancyStatus: "private_landlord" }, 2027).category, 1);
  assert.equal(resolveFlemishCategory({ ...base, occupancyStatus: "social_landlord" }, 2027).category, 4);
});

test("Flemish renovation demo is category 4 and solar demo is category 2", () => {
  const renovation = calculate("vlaanderen", presetQuestionnaire("vlaanderen", "renovation"));
  const solar = calculate("vlaanderen", presetQuestionnaire("vlaanderen", "solar"));
  assert.match(renovation.profileNotes.join(" "), /categorie 4/);
  assert.match(solar.profileNotes.join(" "), /categorie 2/);
  const roof = renovation.measures.find((m) => m.id === "roof");
  const solarRoof = solar.measures.find((m) => m.id === "roof");
  assert.ok((roof?.subsidy ?? 0) > 0);
  assert.equal(solarRoof?.subsidy ?? 0, 0);
  const heatpump = renovation.measures.find((m) => m.id === "heatpump");
  assert.ok((heatpump?.subsidy ?? 0) > 6000);
  assert.equal(renovation.measures.find((m) => m.id === "battery")?.subsidy, 0);
  assert.match(renovation.subsidies.map((s) => s.detail).join(" "), /1 juli 2026/);
  assert.equal(renovation.financing[0]?.amount ? renovation.financing[0].amount > 0 : false, true);
  assert.equal(solar.financing[0]?.detail.includes("1,5%"), true);
  assert.ok((solar.measures.find((m) => m.id === "heatpump")?.subsidy ?? 0) > 0);
  assert.ok((solar.measures.find((m) => m.id === "heatpump")?.subsidy ?? 0) <= 1500);
});

test("category 1 heat pump premium stays capped and insulation is zero", () => {
  const q = {
    ...presetQuestionnaire("vlaanderen", "solar"),
    taxableIncome: 120000,
    secondProperty: false,
    occupancyStatus: "owner_occupier" as const,
  };
  assert.equal(resolveFlemishCategory(q, 2027).category, 1);
  const roof = flemishPremium(q, "roof", 12000, 80);
  const heatpump = flemishPremium(q, "heatpump", 15500, 80);
  assert.equal(roof.amount, 0);
  assert.ok(heatpump.amount > 0 && heatpump.amount <= 1500);
});

test("Walloon reference income subtracts 5000 per dependent", () => {
  const q = { ...emptyQuestionnaire("wallonie"), taxableIncome: 45000, dependents: 1, occupancyStatus: "owner_occupier" as const, rentalIncome: false };
  assert.equal(walloonReferenceIncome(q), 40000);
  assert.equal(walloonCategory(q), "C2");
  assert.equal(walloonReductionRate(q), 0.35);
  assert.equal(walloonReductionRate({ ...q, ecoMaterials: true }), 0.4);
});

test("Walloon demos use C2/C3, PEB F/E and a Rénopack jump", () => {
  const renovation = calculate("wallonie", presetQuestionnaire("wallonie", "renovation"));
  const solar = calculate("wallonie", presetQuestionnaire("wallonie", "solar"));
  assert.equal(renovation.currentLabel, "F");
  assert.equal(solar.currentLabel, "E");
  assert.match(renovation.profileNotes.join(" "), /C2/);
  assert.match(solar.profileNotes.join(" "), /C3/);
  const rec = renovation.scenarios.find((s) => s.id === renovation.recommendedScenarioId);
  const solarRec = solar.scenarios.find((s) => s.id === solar.recommendedScenarioId);
  assert.ok(rec);
  assert.ok(solarRec);
  assert.ok(["A++", "A+", "A", "B", "C", "D"].includes(rec!.labelTo));
  assert.ok(["A++", "A+", "A", "B", "C"].includes(solarRec!.labelTo));
  assert.ok((rec!.subsidy ?? 0) > 0);
  assert.ok((solarRec!.subsidy ?? 0) > 0);
  assert.ok(renovation.criticalWarnings.some((w) => w.includes("acompte")));
  assert.equal(renovation.measures.find((m) => m.id === "solar")?.subsidy ?? 0, 0);
  assert.equal(JSON.stringify(renovation).toLowerCase().includes("audit énergétique réglementaire"), false);
  assert.match(renovation.profileNotes.join(" "), /audit logement/);
});

test("Netherlands subsidy path stays on ISDE and income bands", () => {
  const calc = calculate("nederland", presetQuestionnaire("nederland", "renovation"));
  assert.equal(calc.verifiedOn, "december 2026");
  assert.equal(calc.profileNotes.length, 0);
  assert.equal(calc.criticalWarnings.length, 0);
  assert.ok(calc.subsidies.some((line) => line.name === "ISDE"));
  assert.equal(calc.measures.some((m) => m.id === "hp_boiler"), false);
});
