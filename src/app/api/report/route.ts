import { buildReportContent } from "@/lib/ai/report";
import { saveReport } from "@/lib/storage";
import type { StoredReport } from "@/lib/types";
import { parseRegion, sanitizeFollowUp, sanitizeQuestionnaire } from "@/lib/validate";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    region?: unknown;
    questionnaire?: unknown;
    followUpQuestions?: unknown;
    followUpAnswers?: unknown;
  } | null;
  const region = parseRegion(body?.region);
  if (!region) return Response.json({ error: "Ongeldige regio" }, { status: 400 });
  const questionnaire = sanitizeQuestionnaire(region, body?.questionnaire);
  const followUp = sanitizeFollowUp(body?.followUpQuestions, body?.followUpAnswers);
  const content = await buildReportContent(region, questionnaire, followUp.questions, followUp.answers);
  const id = crypto.randomUUID();
  const report: StoredReport = {
    id,
    region,
    createdAt: new Date().toISOString(),
    synthesisMode: content.synthesisMode,
    questionnaire,
    followUpQuestions: followUp.questions,
    followUpAnswers: followUp.answers,
    calculation: content.calculation,
    narrative: content.narrative,
  };
  await saveReport(report);
  return Response.json({ id, synthesisMode: report.synthesisMode });
}
