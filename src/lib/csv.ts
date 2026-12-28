import type { MeterSummary } from "./types";

function splitLine(line: string): string[] {
  const sep = line.includes(";") && !line.includes(",") ? ";" : line.includes(";") ? ";" : ",";
  return line.split(sep).map((c) => c.trim().replace(/^"|"$/g, ""));
}

function parseNumber(value: string): number | null {
  if (!value) return null;
  const normalized = value.replace(/\s/g, "").replace(",", ".");
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

function findCol(headers: string[], candidates: string[]): number {
  const lower = headers.map((h) => h.toLowerCase());
  return lower.findIndex((h) => candidates.some((c) => h.includes(c)));
}

export function parseMeterCsv(text: string): MeterSummary {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    throw new Error("CSV bevat te weinig rijen.");
  }
  const headers = splitLine(lines[0]);
  const importIdx = findCol(headers, ["afname", "import", "consumption", "verbruik", "usage", "kwh"]);
  const exportIdx = findCol(headers, ["injectie", "export", "teruglever", "injection", "production"]);
  const source: MeterSummary["source"] = headers.some((h) => /fluvius|ean|kwartier/i.test(h))
    ? "fluvius"
    : headers.some((h) => /p1|telegram/i.test(h))
      ? "p1"
      : "generic";

  let importSum = 0;
  let exportSum = 0;
  let peak = 0;
  let rows = 0;
  let importHits = 0;
  let exportHits = 0;

  for (const line of lines.slice(1)) {
    const cols = splitLine(line);
    rows += 1;
    const imp = importIdx >= 0 ? parseNumber(cols[importIdx] ?? "") : null;
    const exp = exportIdx >= 0 ? parseNumber(cols[exportIdx] ?? "") : null;
    if (imp !== null) {
      importSum += imp;
      importHits += 1;
      // Fluvius quarter-hour kWh * 4 = kW
      const looksQuarter = rows > 1000 || /kwartier|quarter/i.test(lines[0]);
      const kw = looksQuarter ? imp * 4 : imp;
      if (kw > peak) peak = kw;
    }
    if (exp !== null) {
      exportSum += exp;
      exportHits += 1;
    }
  }

  const looksQuarter = rows >= 1000;
  const scale = looksQuarter && importSum < 20000 ? 1 : rows > 300 && rows < 9000 && importSum < 20000 ? 1 : 1;
  void scale;

  return {
    source,
    annualImportKwh: importHits ? Math.round(importSum) : null,
    annualExportKwh: exportHits ? Math.round(exportSum) : null,
    peakKw: peak > 0 ? Math.round(peak * 100) / 100 : null,
    rows,
    note: looksQuarter
      ? "Kwartier- of uurdata herkend. Piek is geschat als hoogste intervalwaarde × 4 bij kwartierdata."
      : "Bestand ingelezen. Controleer of de totalen een volledig jaar dekken.",
  };
}
