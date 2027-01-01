import { buildReportContent } from "@/lib/ai/report";
import { calculate } from "@/lib/calc/engine";
import { buildCheck } from "@/lib/calc/checks";
import { fallbackNarrative } from "@/lib/ai/fallback";
import { isCheckProduct, isProductId } from "@/lib/products";
import { saveReport } from "@/lib/storage";
import type { ProductId, StoredReport } from "@/lib/types";
import { parseRegion, sanitizeFollowUp, sanitizeQuestionnaire } from "@/lib/validate";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    region?: unknown;
    product?: unknown;
    questionnaire?: unknown;
    followUpQuestions?: unknown;
    followUpAnswers?: unknown;
  } | null;
  const region = parseRegion(body?.region);
  if (!region) return Response.json({ error: "Ongeldige regio" }, { status: 400 });
  const product: ProductId = isProductId(body?.product) ? body.product : "full";
  const questionnaire = sanitizeQuestionnaire(region, body?.questionnaire);
  const followUp = sanitizeFollowUp(body?.followUpQuestions, body?.followUpAnswers);
  const id = crypto.randomUUID();

  if (isCheckProduct(product)) {
    if (product === "battery" && (!questionnaire.solar || (questionnaire.ownership !== "owner" && questionnaire.ownership !== "buyer"))) {
      return Response.json({ error: "battery_owner_solar" }, { status: 400 });
    }
    const calculation = calculate(region, questionnaire);
    const narrative = fallbackNarrative(region, questionnaire, calculation, []);
    const check = buildCheck(product, region, questionnaire);
    const report: StoredReport = {
      id,
      region,
      createdAt: new Date().toISOString(),
      synthesisMode: "demo",
      product,
      questionnaire,
      followUpQuestions: [],
      followUpAnswers: [],
      calculation,
      narrative,
      check,
    };
    try {
      await saveReport(report);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Rapport kon niet worden bewaard";
      return Response.json({ error: message }, { status: 500 });
    }
    return Response.json({ id, synthesisMode: report.synthesisMode, product });
  }

  const content = await buildReportContent(region, questionnaire, followUp.questions, followUp.answers);
  const report: StoredReport = {
    id,
    region,
    createdAt: new Date().toISOString(),
    synthesisMode: content.synthesisMode,
    product: "full",
    questionnaire,
    followUpQuestions: followUp.questions,
    followUpAnswers: followUp.answers,
    calculation: content.calculation,
    narrative: content.narrative,
  };
  try {
    await saveReport(report);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Rapport kon niet worden bewaard";
    return Response.json({ error: message }, { status: 500 });
  }
  return Response.json({ id, synthesisMode: report.synthesisMode, product: "full" });
}
