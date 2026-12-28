import assert from "node:assert/strict";
import test from "node:test";
import { calculate, labelFor } from "../src/lib/calc/engine";
import { fallbackFollowUp } from "../src/lib/ai/followup";
import { fallbackNarrative } from "../src/lib/ai/fallback";
import { parseMeterCsv } from "../src/lib/csv";
import { presetQuestionnaire } from "../src/lib/presets";

test("Flemish labels follow EPC bands", () => {
  assert.equal(labelFor("vlaanderen", 421), "E");
  assert.equal(labelFor("vlaanderen", 97), "A");
  assert.equal(labelFor("vlaanderen", 350), "D");
});

test("each regional renovation preset produces three scenarios and no battery subsidy in Flanders", () => {
  for (const region of ["vlaanderen", "nederland", "wallonie"] as const) {
    const calc = calculate(region, presetQuestionnaire(region, "renovation"));
    assert.equal(calc.scenarios.length, 3);
    assert.ok(calc.sustainabilityScore > 0);
    assert.ok(calc.measures.length >= 6);
    const narrative = fallbackNarrative(region, presetQuestionnaire(region, "renovation"), calc, []);
    const blob = JSON.stringify(narrative).toLowerCase();
    assert.equal(blob.includes("onafhankelijk"), false);
    assert.equal(blob.includes("indépendant"), false);
    assert.equal(blob.includes("audit énergétique réglementaire"), false);
  }
  const vl = calculate("vlaanderen", presetQuestionnaire("vlaanderen", "solar"));
  const battery = vl.measures.find((m) => m.id === "battery");
  assert.equal(battery?.subsidy, 0);
});

test("solar preset asks a battery follow-up", () => {
  const questions = fallbackFollowUp("nederland", presetQuestionnaire("nederland", "solar"));
  assert.ok(questions.some((q) => q.id === "daytime"));
  assert.ok(questions.length >= 3 && questions.length <= 5);
});

test("csv parser reads import, export and peak", () => {
  const csv = "Van;Afname;Injectie\n2026-01-01 00:00;0.4;0.1\n2026-01-01 00:15;1.2;0\n";
  const parsed = parseMeterCsv(csv);
  assert.equal(parsed.annualImportKwh, 2);
  assert.equal(parsed.annualExportKwh, 0);
  assert.ok((parsed.peakKw ?? 0) > 0);
});
