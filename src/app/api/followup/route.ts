import { generateFollowUp } from "@/lib/ai/followup";
import { aiConfigured } from "@/lib/ai/client";
import { parseRegion, sanitizeQuestionnaire } from "@/lib/validate";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { region?: unknown; questionnaire?: unknown } | null;
  const region = parseRegion(body?.region);
  if (!region) return Response.json({ error: "Ongeldige regio" }, { status: 400 });
  const questionnaire = sanitizeQuestionnaire(region, body?.questionnaire);
  const questions = await generateFollowUp(region, questionnaire);
  return Response.json({ questions, synthesisMode: aiConfigured() ? "live" : "demo" });
}
