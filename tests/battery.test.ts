import assert from "node:assert/strict";
import test from "node:test";
import { calculateBatteryCheck } from "../src/lib/calc/battery";
import { buildBatteryCheck } from "../src/lib/calc/checks";
import { emptyQuestionnaire } from "../src/lib/defaults";

function solarHome() {
  return {
    ...emptyQuestionnaire("vlaanderen"),
    ownership: "owner" as const,
    solar: true,
    solarKwp: 6,
    solarOrientation: "south" as const,
    electricityKwh: 3500,
    injectionKwh: 2800,
    peakKw: 5.2,
    contract: "dynamic" as const,
    constructionYear: 1994,
  };
}

test("battery check uses meter data when a CSV summary is present", () => {
  const q = {
    ...solarHome(),
    meter: { source: "fluvius" as const, annualImportKwh: 3100, annualExportKwh: 2600, peakKw: 4.8, rows: 10, note: "csv" },
  };
  const result = calculateBatteryCheck("vlaanderen", q);
  assert.equal(result.dataSource, "meter");
  assert.equal(result.annualExportKwh, 2600);
  assert.ok(result.capacitySaveEur > 0);
  assert.ok(result.dynamicSaveEur > 0);
});

test("low export and high self-consumption make a battery not profitable", () => {
  const q = {
    ...solarHome(),
    solarKwp: 2.2,
    solarOrientation: "east" as const,
    electricityKwh: 5200,
    injectionKwh: 350,
    contract: "fixed" as const,
  };
  const numbers = calculateBatteryCheck("vlaanderen", q);
  const check = buildBatteryCheck("vlaanderen", q);
  assert.equal(numbers.profitable, false);
  assert.equal(check.verdict, "not_recommended");
  assert.match(check.verdictReason, /Voor jouw situatie raden we een batterij nu af, omdat/);
});

test("Flemish capacity tariff savings stay tied to peak shaving", () => {
  const vl = calculateBatteryCheck("vlaanderen", solarHome());
  const nl = calculateBatteryCheck("nederland", { ...solarHome(), terugleverkosten: 0.08 });
  assert.ok(vl.capacityCostWithout > vl.capacityCostWith);
  assert.equal(nl.capacitySaveEur, 0);
});
