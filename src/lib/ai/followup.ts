import { chatJson } from "./client";
import type { FollowUpQuestion, Questionnaire, RegionId } from "../types";

export function fallbackFollowUp(region: RegionId, q: Questionnaire): FollowUpQuestion[] {
  const fr = region === "wallonie";
  const questions: FollowUpQuestion[] = [];

  if (q.solar && !q.battery) {
    questions.push({
      id: "daytime",
      kind: "choice",
      prompt: fr ? "Êtes-vous souvent à la maison en journée, quand les panneaux produisent?" : "Bent u overdag vaak thuis, wanneer de panelen produceren?",
      help: fr ? "Cela détermine l'intérêt d'une batterie." : "Dit bepaalt of een batterij extra zelfverbruik oplevert.",
      options: fr
        ? [
            { value: "rare", label: "Rarement" },
            { value: "sometimes", label: "Parfois" },
            { value: "often", label: "Souvent" },
          ]
        : [
            { value: "rare", label: "Zelden" },
            { value: "sometimes", label: "Soms" },
            { value: "often", label: "Vaak" },
          ],
    });
  }

  if (q.interest.heatpump >= 3 || q.heating === "gas_old" || q.heating === "oil" || q.boilerAge === "15_25" || q.boilerAge === "gt25") {
    questions.push({
      id: "emitters",
      kind: "choice",
      prompt: fr ? "Comment la chaleur est-elle diffusée dans le logement?" : "Hoe wordt de warmte in de woning afgegeven?",
      help: fr ? "Une pompe à chaleur demande souvent un régime basse température." : "Een warmtepomp vraagt vaak lagere afgiftetemperaturen.",
      options: fr
        ? [
            { value: "radiators", label: "Radiateurs classiques" },
            { value: "floor", label: "Chauffage par le sol" },
            { value: "mixed", label: "Mélange" },
            { value: "unknown", label: "Je ne sais pas" },
          ]
        : [
            { value: "radiators", label: "Klassieke radiatoren" },
            { value: "floor", label: "Vloerverwarming" },
            { value: "mixed", label: "Gemengd" },
            { value: "unknown", label: "Weet ik niet" },
          ],
    });
  }

  if (q.comfort.moisture >= 3 || q.comfort.overheating >= 4) {
    questions.push({
      id: "moisture_rooms",
      kind: "scale",
      prompt: fr ? "À quel point l'humidité ou la surchauffe gêne-t-elle le quotidien?" : "Hoe sterk hinderen vocht of oververhitting het dagelijks gebruik?",
      help: fr ? "1 = à peine, 5 = très gênant." : "1 = nauwelijks, 5 = zeer hinderlijk.",
    });
  }

  if (region === "vlaanderen") {
    questions.push({
      id: "peak_habit",
      kind: "choice",
      prompt: "Gebruikt u vaak meerdere zware toestellen tegelijk, zoals oven, droogkast en laadpaal?",
      help: "Dat beïnvloedt de maandpiek van het capaciteitstarief.",
      options: [
        { value: "rare", label: "Zelden" },
        { value: "sometimes", label: "Soms" },
        { value: "often", label: "Vaak" },
      ],
    });
  }

  if (region === "nederland") {
    questions.push({
      id: "feedin_bill",
      kind: "choice",
      prompt: "Weet u of uw contract na 1 januari 2027 terugleverkosten rekent?",
      help: "Salderen stopt op 1 januari 2027. Terugleverkosten horen op de factuur.",
      options: [
        { value: "yes", label: "Ja, ik ken het bedrag" },
        { value: "no", label: "Nee, nog niet" },
        { value: "unsure", label: "Ik weet het niet" },
      ],
    });
  }

  if (region === "wallonie") {
    questions.push({
      id: "prosumer",
      kind: "choice",
      prompt: "Votre compteur est-il communicant, et êtes-vous au tarif prosumer?",
      help: "Cela change la valeur de l'électricité injectée.",
      options: [
        { value: "yes", label: "Oui" },
        { value: "no", label: "Non" },
        { value: "unknown", label: "Je ne sais pas" },
      ],
    });
  }

  questions.push({
    id: "disruption",
    kind: "scale",
    prompt: fr ? "Dans quelle mesure acceptez-vous des travaux gênants dans les 24 mois?" : "In welke mate aanvaardt u hinderlijke werken in de komende 24 maanden?",
    help: fr ? "1 = le moins possible, 5 = volontiers si le gain est clair." : "1 = zo weinig mogelijk, 5 = graag als de winst duidelijk is.",
  });

  return questions.slice(0, 5);
}

export async function generateFollowUp(region: RegionId, q: Questionnaire): Promise<FollowUpQuestion[]> {
  const fallback = fallbackFollowUp(region, q);
  const language = region === "wallonie" ? "French" : "Dutch";
  const live = await chatJson<{ questions?: FollowUpQuestion[] }>([
    {
      role: "system",
      content: `You write 3 to 5 short follow-up assessment questions for a home renovation advice tool. Language: ${language}. Never use the words onafhankelijk, onafhankelijke, indépendant, indépendante, or "audit énergétique réglementaire". Return JSON: {"questions":[{"id":"slug","prompt":"...","help":"...","kind":"scale"|"choice","options":[{"value":"...","label":"..."}]}]}. Scale questions have no options. Keep questions specific to the customer profile.`,
    },
    {
      role: "user",
      content: JSON.stringify({ region, questionnaire: q }),
    },
  ]);
  if (!live?.questions?.length) return fallback;
  return live.questions.slice(0, 5).map((question, index) => ({
    id: question.id || `q${index + 1}`,
    prompt: question.prompt,
    help: question.help || "",
    kind: question.kind === "choice" ? "choice" : "scale",
    options: question.kind === "choice" ? question.options : undefined,
  }));
}
