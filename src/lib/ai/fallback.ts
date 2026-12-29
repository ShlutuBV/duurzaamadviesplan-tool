import { euro, num } from "../format";
import { REGIONS } from "../regions";
import type { CalculationResult, FollowUpAnswer, Narrative, Questionnaire, RegionId } from "../types";

function topPriorities(q: Questionnaire, fr: boolean): string[] {
  const labels = fr
    ? {
        bill: "baisser la facture",
        comfort: "améliorer le confort",
        independence: "gagner en autonomie",
        value: "valoriser le logement et le label",
        obligation: "respecter une obligation de rénovation",
        co2: "réduire le CO₂",
        ev: "préparer la recharge d'un véhicule",
      }
    : {
        bill: "de energiefactuur verlagen",
        comfort: "comfort verbeteren",
        independence: "meer eigen energie",
        value: "woningwaarde en label",
        obligation: "voldoen aan de renovatieplicht",
        co2: "CO₂ verminderen",
        ev: "klaar zijn voor elektrisch rijden",
      };
  return (Object.entries(q.priorities) as [keyof typeof labels, number][])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([key]) => labels[key]);
}

export function fallbackNarrative(
  region: RegionId,
  q: Questionnaire,
  calc: CalculationResult,
  answers: FollowUpAnswer[],
): Narrative {
  const fr = region === "wallonie";
  const locale = fr ? "fr" : "nl";
  const brand = REGIONS[region].brand;
  const scenario = calc.scenarios.find((s) => s.id === calc.recommendedScenarioId) ?? calc.scenarios[1];
  const priorities = topPriorities(q, fr);
  const battery = calc.measures.find((m) => m.id === "battery");
  const heatpump = calc.measures.find((m) => m.id === "heatpump");
  const daytime = answers.find((a) => a.id === "daytime")?.value;

  const executiveSummary = fr
    ? `${brand} a établi un conseil personnalisé pour ce logement à ${q.municipality || "Wallonie"}. Le score de durabilité estimé est de ${calc.sustainabilityScore}/100. Le label PEB estimé est ${calc.currentLabel}; le scénario conseillé, ${scenario.name}, vise ${scenario.labelTo}. Les priorités exprimées sont ${priorities.join(", ")}. L'investissement indicatif se situe entre ${euro(scenario.investment.low, locale)} et ${euro(scenario.investment.high, locale)}, avec une aide estimée de ${euro(scenario.subsidy, locale)}. L'économie annuelle indicative est de ${euro(scenario.annualSavingEur, locale)}. Ces chiffres ne constituent ni un devis, ni un certificat PEB.`
    : `${brand} heeft een persoonlijk advies op maat gemaakt voor deze woning in ${q.municipality || REGIONS[region].country}. De geschatte duurzaamheidsscore is ${calc.sustainabilityScore}/100. Het geschatte ${REGIONS[region].labelName} is ${calc.currentLabel}; het aanbevolen scenario ${scenario.name} mikt op ${scenario.labelTo}. De hoogste prioriteiten zijn ${priorities.join(", ")}. De investering ligt indicatief tussen ${euro(scenario.investment.low, locale)} en ${euro(scenario.investment.high, locale)}, met een geschatte premie of subsidie van ${euro(scenario.subsidy, locale)}. De jaarlijkse besparing is indicatief ${euro(scenario.annualSavingEur, locale)}. Dit is geen offerte en geen officieel ${REGIONS[region].labelName}.`;

  const situation = fr
    ? `Le logement fait ${num(q.floorAreaM2, locale)} m², construit dans la période indiquée, pour ${q.householdSize} personne(s). La consommation réelle est de ${num(calc.actualElectricityKwh, locale)} kWh d'électricité et ${num(calc.actualFuel, locale)} ${calc.fuelUnit === "liter" ? "litres" : "m³"}. Le modèle estime ${num(calc.modeledFuel, locale)} ${calc.fuelUnit === "liter" ? "litres" : "m³"} pour le chauffage. Les notes de confort montrent où le quotidien coince: courants d'air ${q.comfort.drafts}/5, sols froids ${q.comfort.coldFloors}/5, surchauffe ${q.comfort.overheating}/5, humidité ${q.comfort.moisture}/5.`
    : `De woning is ${num(q.floorAreaM2, locale)} m², uit de opgegeven bouwperiode, met ${q.householdSize} bewoner(s). Het werkelijke verbruik is ${num(calc.actualElectricityKwh, locale)} kWh stroom en ${num(calc.actualFuel, locale)} ${calc.fuelUnit === "liter" ? "liter" : "m³"}. Het model schat ${num(calc.modeledFuel, locale)} ${calc.fuelUnit === "liter" ? "liter" : "m³"} voor verwarming. De comfortscores tonen waar het dagelijks knelt: tocht ${q.comfort.drafts}/5, koude vloeren ${q.comfort.coldFloors}/5, oververhitting ${q.comfort.overheating}/5, vocht ${q.comfort.moisture}/5.`;

  const honestAdvice = [
    ...(fr
      ? ["Traitez d'abord l'enveloppe. Isoler et améliorer le vitrage rend le chauffage plus efficace et évite d'acheter une installation trop grande."]
      : ["Pak eerst de schil aan. Isolatie en beter glas maken elke volgende installatie kleiner en efficiënter."]),
    ...calc.honestWarnings,
  ];

  if (battery && battery.verdict === "not_priority" && (q.solar || q.interest.battery >= 4)) {
    honestAdvice.push(
      fr
        ? `N'achetez pas encore une batterie uniquement parce que vous avez des panneaux. L'économie annuelle estimée est de ${euro(battery.annualSavingEur, locale)}; le retour dépasse souvent 15 ans si l'on ne regarde que le prix de l'énergie.${daytime === "often" ? " Une présence en journée augmente déjà l'autoconsommation sans batterie." : ""}`
        : `Koop nog geen thuisbatterij alleen omdat er zonnepanelen liggen. De geschatte jaarbesparing is ${euro(battery.annualSavingEur, locale)}; de terugverdientijd loopt vaak boven 15 jaar als u alleen naar de energieprijs kijkt.${daytime === "often" ? " Overdag thuis zijn verhoogt het zelfverbruik al zonder batterij." : ""}`,
    );
  }
  if (heatpump && heatpump.verdict === "not_priority" && q.interest.heatpump >= 3) {
    honestAdvice.push(
      fr
        ? "N'installez pas encore une pompe à chaleur complète si la toiture, les murs ou le vitrage restent faibles. Une solution hybride ou le remplacement de la chaudière peut attendre le bon moment naturel."
        : "Plaats nog geen volledige warmtepomp zolang dak, muren of glas zwak blijven. Een hybride oplossing of ketelvervanging kan wachten tot het juiste natuurlijke moment.",
    );
  }

  const products: Record<string, string> = {};
  for (const measure of calc.measures) {
    const investmentText = measure.investment.mid > 0
      ? fr
        ? `Investissement indicatif ${euro(measure.investment.low, locale)} à ${euro(measure.investment.high, locale)}. `
        : `Investering indicatief ${euro(measure.investment.low, locale)} tot ${euro(measure.investment.high, locale)}. `
      : "";
    products[measure.id] = fr
      ? `${measure.alreadyDone ? "Déjà présent. " : ""}${measure.applicable ? "Applicable à ce logement." : "Peu pertinent dans cette situation."} ${investmentText}Économie ${euro(measure.annualSavingEur, locale)} par an. Verdict: ${measure.verdict === "recommended" ? "conseillé" : measure.verdict === "consider" ? "à envisager" : "pas prioritaire"}. ${measure.subsidyNote}`
      : `${measure.alreadyDone ? "Al aanwezig. " : ""}${measure.applicable ? "Van toepassing op deze woning." : "In deze situatie weinig relevant."} ${investmentText}Besparing ${euro(measure.annualSavingEur, locale)} per jaar. Oordeel: ${measure.verdict === "recommended" ? "aanrader" : measure.verdict === "consider" ? "overwegen" : "niet prioritair"}. ${measure.subsidyNote}`;
  }

  const year1 = q.planRoof || calc.resolved.roof === "none" || calc.resolved.roof === "poor"
    ? fr ? "Toiture et ventilation" : "Dak en ventilatie"
    : fr ? "Enveloppe prioritaire" : "Prioritaire schil";
  const year2 = q.planWindows ? (fr ? "Châssis et vitrage" : "Ramen en glas") : fr ? "Murs ou sol" : "Muren of vloer";
  const year3 = q.planBoiler ? (fr ? "Chauffage" : "Verwarming") : fr ? "Préparer le chauffage" : "Verwarming voorbereiden";

  return {
    executiveSummary,
    situation,
    priorities: fr
      ? `Les notes du client placent ${priorities[0]} en tête. Le conseil suit cet ordre, sans pousser une mesure qui ne colle pas au budget ou à l'état du logement.`
      : `De klantscores zetten ${priorities[0]} bovenaan. Het advies volgt die volgorde en duwt geen maatregel die niet past bij budget of woningstaat.`,
    honestAdvice,
    scenarios: fr
      ? `Trois scénarios sont comparés: Essentiel, Confort et Vision 2030. Le scénario retenu est ${scenario.name}, parce qu'il relie le budget, les priorités et l'état actuel de l'enveloppe.`
      : `Drie scenario's staan naast elkaar: Instap, Comfort en Toekomstklaar. Het gekozen scenario is ${scenario.name}, omdat het budget, prioriteiten en de huidige schil samenbrengt.`,
    products,
    roadmap: [
      { year: fr ? "Année 1" : "Jaar 1", title: year1, detail: fr ? "Commencer par les pertes les plus visibles et régler la ventilation avant d'étancher davantage." : "Begin bij de grootste verliezen en regel ventilatie voordat u verder luchtdicht maakt." },
      { year: fr ? "Année 2" : "Jaar 2", title: year2, detail: fr ? "Profiter d'un moment naturel: châssis, façade ou sol, selon l'état réel." : "Gebruik een natuurlijk moment: ramen, gevel of vloer, afhankelijk van de echte staat." },
      { year: fr ? "Année 3" : "Jaar 3", title: year3, detail: fr ? "Remplacer ou adapter le chauffage seulement quand l'enveloppe le permet." : "Vervang of pas de verwarming pas aan wanneer de schil dat toelaat." },
      { year: fr ? "Année 4" : "Jaar 4", title: fr ? "Solaire et pilotage" : "Zon en sturing", detail: fr ? "Ajouter ou optimiser le photovoltaïque, puis seulement étudier une batterie." : "Zonnepanelen toevoegen of optimaliseren, en pas daarna een batterij onderzoeken." },
      { year: fr ? "Année 5" : "Jaar 5", title: fr ? "Contrôle et suite" : "Controle en vervolg", detail: fr ? "Comparer devis, aides et consommation réelle après les premiers travaux." : "Vergelijk offertes, premies en het echte verbruik na de eerste werken." },
    ],
    subsidies: fr
      ? `Les aides ci-dessous suivent les règles vérifiées le ${calc.verifiedOn}. Le montant retenu pour le scénario conseillé est ${euro(scenario.subsidy, locale)}. Les conditions, les régimes arrêtés et le financement sont détaillés dans les lignes suivantes.`
      : `De steun hieronder volgt de regels gecontroleerd op ${calc.verifiedOn}. Voor het aanbevolen scenario is ${euro(scenario.subsidy, locale)} geraamd. Voorwaarden, gestopte regelingen en financiering staan in de regels hieronder.`,
    assumptions: fr
      ? "Les montants utilisent des prix indicatifs de décembre 2026, une autoconsommation standard et une fourchette d'investissement de ±15%. Une hausse ou une baisse de 20% des prix de l'énergie change l'économie annuelle dans la même proportion."
      : "De bedragen gebruiken indicatieve prijzen van december 2026, een standaard zelfverbruik en een investeringsband van ±15%. Als energieprijzen 20% stijgen of dalen, beweegt de jaarbesparing in dezelfde richting.",
    nextStep: fr
      ? "La prochaine étape est un entretien pour vérifier les hypothèses, lire un devis existant et, si vous le souhaitez, demander une exécution auprès d'un partenaire d'installation affilié. Une remise éventuelle est une réduction conditionnelle sur la facture d'installation, accordée par ce partenaire, non convertible en argent."
      : "De volgende stap is een gesprek om de aannames te toetsen, een bestaande offerte te lezen en desgewenst uitvoering te vragen bij een aangesloten installatiepartner. Een eventuele korting is een voorwaardelijke installatiekorting van die partner, niet inwisselbaar tegen geld.",
  };
}
