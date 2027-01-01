import assert from "node:assert/strict";
import test from "node:test";
import { fallbackNarrative } from "../src/lib/ai/fallback";
import { calculate } from "../src/lib/calc/engine";
import { buildTeaser } from "../src/lib/payments/teaser";
import { presetQuestionnaire } from "../src/lib/presets";
import type { StoredReport } from "../src/lib/types";

test("teaser shows current situation and at most two priorities, not the full report body", () => {
  const questionnaire = presetQuestionnaire("vlaanderen", "renovation");
  const calculation = calculate("vlaanderen", questionnaire);
  const narrative = fallbackNarrative("vlaanderen", questionnaire, calculation, []);
  const report: StoredReport = {
    id: "teaser-report",
    region: "vlaanderen",
    createdAt: new Date().toISOString(),
    synthesisMode: "demo",
    questionnaire,
    followUpQuestions: [],
    followUpAnswers: [],
    calculation,
    narrative,
  };
  const teaser = buildTeaser(report);
  assert.equal(teaser.situation, narrative.situation);
  assert.ok(teaser.priorities.length >= 1 && teaser.priorities.length <= 2);
  const blob = JSON.stringify(teaser);
  assert.equal(blob.includes(narrative.executiveSummary), false);
  assert.equal(blob.includes("roadmap"), false);
});
