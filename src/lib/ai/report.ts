import { calculate } from "../calc/engine";
import { chatJson } from "./client";
import { fallbackNarrative } from "./fallback";
import type { CalculationResult, FollowUpAnswer, FollowUpQuestion, Narrative, Questionnaire, RegionId } from "../types";

const FORBIDDEN = [/onafhankelijk/i, /indépendant/i, /audit énergétique réglementaire/i, /betaal €?\s*\d+.*krijg/i];

function cleanText(value: string): string {
  let text = value;
  for (const pattern of FORBIDDEN) text = text.replace(pattern, "");
  return text.trim();
}

function sanitizeNarrative(narrative: Narrative): Narrative {
  return {
    executiveSummary: cleanText(narrative.executiveSummary),
    situation: cleanText(narrative.situation),
    priorities: cleanText(narrative.priorities),
    honestAdvice: narrative.honestAdvice.map(cleanText).filter(Boolean),
    scenarios: cleanText(narrative.scenarios),
    products: Object.fromEntries(Object.entries(narrative.products).map(([k, v]) => [k, cleanText(v)])),
    roadmap: narrative.roadmap.map((step) => ({
      year: cleanText(step.year),
      title: cleanText(step.title),
      detail: cleanText(step.detail),
    })),
    subsidies: cleanText(narrative.subsidies),
    assumptions: cleanText(narrative.assumptions),
    nextStep: cleanText(narrative.nextStep),
  };
}

export async function buildReportContent(
  region: RegionId,
  questionnaire: Questionnaire,
  followUpQuestions: FollowUpQuestion[],
  followUpAnswers: FollowUpAnswer[],
): Promise<{ calculation: CalculationResult; narrative: Narrative; synthesisMode: "live" | "demo" }> {
  const calculation = calculate(region, questionnaire);
  const fallback = fallbackNarrative(region, questionnaire, calculation, followUpAnswers);
  const language = region === "wallonie" ? "French" : "Dutch";
  const live = await chatJson<Narrative>([
    {
      role: "system",
      content: `You write a personalized home sustainability advice report in natural ${language}. Use ONLY the numbers provided in the calculation JSON. Never invent euro amounts, kWh, subsidies or payback figures. Never use the words onafhankelijk, onafhankelijke, indépendant, indépendante. In Wallonia never use "audit énergétique réglementaire"; call the product Plan Rénovation Durable or conseil personnalisé en rénovation énergétique. Use "audit logement" only for the official Walloon financing condition, and state that Plan Rénovation Durable is a private advice plan, not an official audit report. Describe any partner discount as a conditional installation discount granted by an affiliated installation partner, not redeemable for cash. Do not invent testimonials. Be honest when a measure should wait. Return JSON with keys executiveSummary, situation, priorities, honestAdvice (string array), scenarios, products (object keyed by measure id), roadmap (array of {year,title,detail}), subsidies, assumptions, nextStep.`,
    },
    {
      role: "user",
      content: JSON.stringify({ region, questionnaire, followUpQuestions, followUpAnswers, calculation }),
    },
  ]);

  if (!live?.executiveSummary) {
    return { calculation, narrative: fallback, synthesisMode: "demo" };
  }
  return {
    calculation,
    narrative: sanitizeNarrative({ ...fallback, ...live, products: { ...fallback.products, ...(live.products ?? {}) } }),
    synthesisMode: "live",
  };
}
