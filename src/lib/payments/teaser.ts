import { checkTeaser } from "../calc/checks";
import type { StoredReport } from "../types";

export interface ReportTeaser {
  situation: string;
  currentLabel: string;
  currentScore: number;
  sustainabilityScore: number;
  priorities: string[];
  product?: string;
  verdictTitle?: string;
}

export function buildTeaser(report: StoredReport): ReportTeaser {
  if (report.check) {
    const teaser = checkTeaser(report.check);
    return {
      situation: teaser.situation,
      currentLabel: report.calculation.currentLabel,
      currentScore: report.calculation.currentScore,
      sustainabilityScore: report.calculation.sustainabilityScore,
      priorities: teaser.priorities,
      product: report.check.product,
      verdictTitle: report.check.verdictTitle,
    };
  }
  const priorities = report.calculation.sequence.filter(Boolean).slice(0, 2);
  if (priorities.length === 0 && report.narrative.priorities) {
    priorities.push(report.narrative.priorities.split(/(?<=\.)\s/)[0] ?? report.narrative.priorities);
  }
  return {
    situation: report.narrative.situation,
    currentLabel: report.calculation.currentLabel,
    currentScore: report.calculation.currentScore,
    sustainabilityScore: report.calculation.sustainabilityScore,
    priorities,
    product: "full",
  };
}
