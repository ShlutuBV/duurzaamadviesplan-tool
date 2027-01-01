import { calculate } from "./engine";
import { batteryVatNote, calculateBatteryCheck } from "./battery";
import { euro, num } from "../format";
import {
  flemishPremium,
  requiredWalloonLabel,
  resolveFlemishCategory,
  vatNote,
  walloonCategory,
  walloonEligibility,
} from "../rules/belgium";
import type { CheckResult, Locale, Questionnaire, RegionId } from "../types";

function loc(region: RegionId): Locale {
  return region === "wallonie" ? "fr" : "nl";
}

function t(region: RegionId, nl: string, fr: string): string {
  return region === "wallonie" ? fr : nl;
}

export function buildBatteryCheck(region: RegionId, q: Questionnaire): CheckResult {
  const locale = loc(region);
  const numbers = calculateBatteryCheck(region, q);
  const profitable = numbers.profitable;
  const reason = profitable
    ? t(
        region,
        `Met uw gegevens stijgt het zelfverbruik van ${Math.round(numbers.selfConsumptionWithout * 100)}% naar ${Math.round(numbers.selfConsumptionWith * 100)}%. De geschatte terugverdientijd is ${numbers.paybackYears} jaar.`,
        `Avec vos données, l'autoconsommation passe de ${Math.round(numbers.selfConsumptionWithout * 100)}% à ${Math.round(numbers.selfConsumptionWith * 100)}%. Le retour estimé est de ${numbers.paybackYears} ans.`,
      )
    : t(
        region,
        `Voor jouw situatie raden we een batterij nu af, omdat ${
          !q.solar
            ? "er geen zonnepanelen zijn"
            : numbers.annualExportKwh < 800
              ? "er te weinig teruglevering is om een batterij te vullen"
              : numbers.selfConsumptionWithout >= 0.7
                ? "u de zonnestroom al grotendeels zelf gebruikt"
                : `de terugverdientijd rond ${numbers.paybackYears ?? "onbekend"} jaar ligt en daarmee te lang is`
        }.`,
        `Pour votre situation, nous déconseillons une batterie maintenant, parce que ${
          !q.solar
            ? "il n'y a pas de panneaux"
            : numbers.annualExportKwh < 800
              ? "l'injection est trop faible pour remplir une batterie"
              : numbers.selfConsumptionWithout >= 0.7
                ? "vous consommez déjà presque toute votre production solaire"
                : `le retour est d'environ ${numbers.paybackYears ?? "inconnu"} ans, donc trop long`
        }.`,
      );

  const notes = [
    numbers.dataSource === "meter"
      ? t(region, "Berekend op uw eigen meterdata.", "Calculé sur vos propres données de compteur.")
      : t(region, "Geen CSV: schatting uit verbruik en aantal panelen.", "Pas de CSV: estimation à partir de la consommation et du nombre de panneaux."),
    batteryVatNote(region, q),
    region === "nederland"
      ? "Salderen stopt op 1 januari 2027. Teruglevering is daarna minder waard; dat zit in deze raming."
      : region === "vlaanderen"
        ? "Er is geen Vlaamse batterijpremie. Het capaciteitstarief rekent met piekafvlakking."
        : "En Wallonie, l'injection est peu rémunérée. Le tarif prosumer et la redevance réseau restent ceux du moteur régional.",
    q.contract === "dynamic"
      ? t(region, "Dynamisch contract: extra voordeel door laden bij lage prijs is meegenomen.", "Contrat dynamique: le chargement aux heures bon marché est inclus.")
      : t(region, "Geen dynamisch contract: er is geen extra laadvoordeel bij lage prijzen gerekend.", "Pas de contrat dynamique: aucun gain de chargement aux heures bon marché n'est compté."),
  ];

  return {
    product: "battery",
    headline: t(region, "Batterijcheck", "Check batterie"),
    verdict: profitable ? "consider" : "not_recommended",
    verdictTitle: profitable
      ? t(region, "Een batterij kan in deze situatie interessant zijn", "Une batterie peut être intéressante dans cette situation")
      : t(region, "Voor jouw situatie raden we een batterij nu af", "Pour votre situation, nous déconseillons une batterie maintenant"),
    verdictReason: reason,
    dataSource: numbers.dataSource,
    metrics: [
      { label: t(region, "Zelfverbruik zonder batterij", "Autoconsommation sans batterie"), value: `${Math.round(numbers.selfConsumptionWithout * 100)}%` },
      { label: t(region, "Zelfverbruik met batterij", "Autoconsommation avec batterie"), value: `${Math.round(numbers.selfConsumptionWith * 100)}%` },
      { label: t(region, "Jaarlijkse besparing", "Économie annuelle"), value: euro(numbers.annualSaveEur, locale) },
      { label: t(region, "Terugverdientijd", "Retour"), value: numbers.paybackYears ? `${numbers.paybackYears} ${t(region, "jaar", "ans")}` : "—" },
      { label: t(region, "Investering incl. btw", "Investissement TVA comprise"), value: euro(numbers.investmentInclEur, locale) },
    ],
    sections: [
      {
        title: t(region, "Meterdata en zelfverbruik", "Données compteur et autoconsommation"),
        body: t(
          region,
          `Afname ${num(numbers.annualImportKwh, locale)} kWh, teruglevering ${num(numbers.annualExportKwh, locale)} kWh, geschatte opbrengst ${num(numbers.solarYieldKwh, locale)} kWh.`,
          `Prélèvement ${num(numbers.annualImportKwh, locale)} kWh, injection ${num(numbers.annualExportKwh, locale)} kWh, production estimée ${num(numbers.solarYieldKwh, locale)} kWh.`,
        ),
      },
      {
        title: t(region, "Capaciteitstarief, contract en gevoeligheid", "Tarif, contrat et sensibilité"),
        body:
          region === "vlaanderen"
            ? `Piek ${numbers.peakWithoutKw} kW → ${numbers.peakWithKw} kW. Capaciteitskost ${euro(numbers.capacityCostWithout, locale)} → ${euro(numbers.capacityCostWith, locale)}. Energiebesparing ${euro(numbers.energySaveEur, locale)}, piekbesparing ${euro(numbers.capacitySaveEur, locale)}, dynamisch voordeel ${euro(numbers.dynamicSaveEur, locale)}.`
            : t(
                region,
                `Energiebesparing ${euro(numbers.energySaveEur, locale)}. Dynamisch voordeel ${euro(numbers.dynamicSaveEur, locale)}.`,
                `Économie d'énergie ${euro(numbers.energySaveEur, locale)}. Gain dynamique ${euro(numbers.dynamicSaveEur, locale)}.`,
              ),
        items: [
          t(region, `Optimistisch (−20% terugverdientijd-basis): ${numbers.paybackOptimisticYears ?? "—"} jaar`, `Optimiste: ${numbers.paybackOptimisticYears ?? "—"} ans`),
          t(region, `Pessimistisch: ${numbers.paybackPessimisticYears ?? "—"} jaar`, `Pessimiste: ${numbers.paybackPessimisticYears ?? "—"} ans`),
        ],
      },
      {
        title: t(region, "Regels en aannames", "Règles et hypothèses"),
        body: notes.join(" "),
      },
    ],
    disclaimer: t(
      region,
      "Dit is een indicatieve check, geen offerte. Wij verkopen zelf geen batterijen.",
      "Ceci est un check indicatif, pas un devis. Nous ne vendons pas de batteries.",
    ),
  };
}

export function buildSolarCheck(region: RegionId, q: Questionnaire): CheckResult {
  const locale = loc(region);
  const calc = calculate(region, q);
  const solar = calc.measures.find((m) => m.id === "solar");
  const battery = calc.measures.find((m) => m.id === "battery");
  const suitable = Boolean(solar?.applicable && !solar.alreadyDone && q.orientation !== "north" && q.shading !== "heavy");
  return {
    product: "solar",
    headline: t(region, "Zonnepanelencheck", "Check panneaux solaires"),
    verdict: suitable ? "consider" : "not_recommended",
    verdictTitle: suitable
      ? t(region, "Het dak lijkt geschikt voor verder onderzoek", "La toiture semble adaptée à un examen plus poussé")
      : t(region, "Zonnepanelen zijn in deze situatie nu niet de eerste stap", "Les panneaux ne sont pas la première étape dans cette situation"),
    verdictReason: suitable
      ? t(
          region,
          `Geschatte opbrengst ${num(solar?.annualSavingKwh ?? 0, locale)} kWh per jaar, zelfverbruik rond ${Math.round(calc.prices.selfConsumption * 100)}%.`,
          `Production estimée ${num(solar?.annualSavingKwh ?? 0, locale)} kWh par an, autoconsommation autour de ${Math.round(calc.prices.selfConsumption * 100)}%.`,
        )
      : t(
          region,
          q.solar ? "Er liggen al panelen. Een batterijcheck is dan zinvoller." : "Noordoriëntatie of zware schaduw maakt een standaardinstallatie nu ongeschikt.",
          q.solar ? "Des panneaux sont déjà présents. Un check batterie est alors plus utile." : "Une orientation nord ou un ombrage important rend une installation standard peu adaptée.",
        ),
    dataSource: q.meter ? "meter" : "answers",
    metrics: [
      { label: t(region, "Geschatte opbrengst", "Production estimée"), value: `${num(solar?.annualSavingKwh ?? calc.solarYieldKwh, locale)} kWh` },
      { label: t(region, "Zelfverbruik", "Autoconsommation"), value: `${Math.round(calc.prices.selfConsumption * 100)}%` },
      { label: t(region, "Investering", "Investissement"), value: solar ? euro(solar.investment.mid, locale) : "—" },
      { label: t(region, "Terugverdientijd", "Retour"), value: solar?.paybackYears ? `${solar.paybackYears} ${t(region, "jaar", "ans")}` : "—" },
    ],
    sections: [
      {
        title: t(region, "Dak en opbrengst", "Toiture et production"),
        body: t(
          region,
          `Oriëntatie ${q.orientation}, schaduw ${q.shading}, dak ${q.roofType}. Focus in Wallonië: vrijstaande woningen zonder panelen.`,
          `Orientation ${q.orientation}, ombrage ${q.shading}, toiture ${q.roofType}. Focus Wallonie: maisons 4 façades sans panneaux.`,
        ),
      },
      {
        title: t(region, "Huidige regels", "Règles actuelles"),
        body:
          region === "wallonie"
            ? "Pas de prime pour les panneaux dans cette estimation. Le tarif prosumer / redevance réseau suit le moteur régional. L'injection est peu rémunérée."
            : region === "nederland"
              ? "Geen ISDE voor zonnepanelen. Salderen stopt op 1 januari 2027."
              : solar?.subsidyNote ?? "Geen premie voor zonnepanelen.",
      },
      {
        title: t(region, "Optie batterij", "Option batterie"),
        body: battery?.watchouts[0] ?? t(region, "Een batterij is pas zinvol als er voldoende teruglevering is.", "Une batterie n'a de sens que s'il y a assez d'injection."),
      },
    ],
    disclaimer: t(region, "Dit is geen offerte. Wij verkopen zelf geen zonnepanelen.", "Ceci n'est pas un devis. Nous ne vendons pas de panneaux."),
  };
}

export function buildHeatpumpCheck(region: RegionId, q: Questionnaire): CheckResult {
  const locale = loc(region);
  const calc = calculate(region, q);
  const hp = calc.measures.find((m) => m.id === "heatpump");
  const hybrid = calc.measures.find((m) => m.id === "hybrid");
  const insulated = ["good", "excellent"].includes(calc.resolved.roof) && ["good", "excellent", "moderate"].includes(calc.resolved.walls);
  const lowTemp = q.heatEmitters === "floor" || q.heatEmitters === "radiators_low";
  const suitable = insulated && (lowTemp || q.heatEmitters === "unknown");
  const type = !insulated ? "hybrid" : q.heatEmitters === "air" ? "air_air" : q.heatEmitters === "floor" ? "ground_or_air" : "air_water";
  const typeLabel =
    type === "hybrid"
      ? t(region, "Eerst isolatie, eventueel hybride als tussenstap", "D'abord l'isolation, éventuellement une hybride comme étape")
      : type === "air_air"
        ? t(region, "Lucht-lucht kan voor bijverwarming; geen volledige vervanging", "Air-air possible en appoint; pas un remplacement complet")
        : type === "ground_or_air"
          ? t(region, "Lucht-water of geothermie, als de bodem en het budget passen", "Air-eau ou géothermie, si le sol et le budget conviennent")
          : t(region, "Lucht-water warmtepomp", "Pompe à chaleur air-eau");

  const premium =
    region === "vlaanderen"
      ? flemishPremium(q, "heatpump", hp?.investment.mid ?? 12000, 0)
      : { amount: hp?.subsidy ?? 0, note: hp?.subsidyNote ?? "" };
  const category = region === "vlaanderen" ? resolveFlemishCategory(q, 2027) : null;

  return {
    product: "heatpump",
    headline: t(region, "Warmtepompcheck", "Check pompe à chaleur"),
    verdict: suitable && (hp?.paybackYears ?? 99) <= 15 ? "consider" : "not_recommended",
    verdictTitle: suitable
      ? t(region, "Een warmtepomp is het onderzoeken waard", "Une pompe à chaleur mérite d'être étudiée")
      : t(region, "Voor jouw situatie raden we een volledige warmtepomp nu af", "Pour votre situation, nous déconseillons une pompe à chaleur complète maintenant"),
    verdictReason: suitable
      ? t(region, `Afgifte en isolatie laten lage temperaturen toe. Type: ${typeLabel}.`, `L'émission et l'isolation permettent de basses températures. Type: ${typeLabel}.`)
      : t(
          region,
          `voor jouw situatie raden we een batterij nu af`.replace("batterij", "volledige warmtepomp") +
            `, omdat ${!insulated ? "de schil nog te zwak is voor lage aanvoertemperaturen" : "het afgiftesysteem nu te hoge temperaturen vraagt"}.`,
          `pour votre situation, nous déconseillons une pompe à chaleur complète maintenant, parce que ${
            !insulated ? "l'enveloppe est encore trop faible pour de basses températures" : "le système d'émission demande encore des températures trop élevées"
          }.`,
        ),
    dataSource: "answers",
    metrics: [
      { label: t(region, "Aanbevolen type", "Type conseillé"), value: typeLabel },
      { label: t(region, "Investering", "Investissement"), value: hp ? euro(hp.investment.mid, locale) : "—" },
      { label: t(region, "Jaarlijkse besparing", "Économie annuelle"), value: hp ? euro(hp.annualSavingEur, locale) : "—" },
      { label: t(region, "Premie / steun", "Aide"), value: euro(premium.amount, locale) },
    ],
    sections: [
      {
        title: t(region, "Geschiktheid", "Adéquation"),
        body: t(
          region,
          `Isolatie dak ${calc.resolved.roof}, muren ${calc.resolved.walls}. Afgifte: ${q.heatEmitters}. Lage temperatuur is nodig voor een hoog rendement.`,
          `Isolation toiture ${calc.resolved.roof}, murs ${calc.resolved.walls}. Émission: ${q.heatEmitters}. Une basse température est nécessaire pour un bon rendement.`,
        ),
      },
      {
        title: t(region, "Premies en btw", "Aides et TVA"),
        body:
          region === "vlaanderen"
            ? `${category?.reason ?? ""} ${premium.note} ${vatNote(region, q, "heatpump")}`
            : region === "wallonie"
              ? "En Wallonie, une pompe à chaleur n'est aidée que dans un projet global Rénopack/Rénoprêt, avec audit logement. Cette check n'est pas cet audit."
              : hp?.subsidyNote ?? "ISDE kan gelden; check de actuele voorwaarden.",
      },
      {
        title: t(region, "Hybride als tussenstap", "Hybride comme étape"),
        body: hybrid?.watchouts[0] ?? t(region, "Een hybride blijft deels op gas.", "Une hybride reste en partie au gaz."),
      },
    ],
    disclaimer: t(region, "Dit is geen offerte. Wij verkopen zelf geen warmtepompen.", "Ceci n'est pas un devis. Nous ne vendons pas de pompes à chaleur."),
  };
}

export function buildRenovationCheck(region: RegionId, q: Questionnaire): CheckResult {
  const locale = loc(region);
  const calc = calculate(region, q);
  const scenario = calc.scenarios.find((s) => s.id === calc.recommendedScenarioId) ?? calc.scenarios[1];
  const wa = region === "wallonie" ? walloonEligibility(q, calc.currentLabel) : null;
  const needed = region === "wallonie" ? requiredWalloonLabel(calc.currentLabel) : calc.currentLabel === "E" || calc.currentLabel === "F" ? "D" : null;

  return {
    product: "renovation",
    headline: t(region, "Renovatie/EPC-check", "Check rénovation PEB"),
    verdict: "consider",
    verdictTitle: t(region, `Geschat label ${calc.currentLabel}`, `Label estimé ${calc.currentLabel}`),
    verdictReason: t(
      region,
      `Het aanbevolen pad mikt op label ${scenario.labelTo}. ${calc.obligation ?? "Er is geen automatische renovatieplicht berekend."}`,
      `Le parcours conseillé vise le label ${scenario.labelTo}. ${calc.obligation ?? "Aucune obligation automatique n'est calculée."}`,
    ),
    dataSource: "answers",
    metrics: [
      { label: t(region, "Huidig label", "Label actuel"), value: calc.currentLabel },
      { label: t(region, "Doellabel", "Label cible"), value: scenario.labelTo },
      { label: t(region, "Score", "Score"), value: `${calc.currentScore} → ${scenario.scoreTo}` },
      {
        label: region === "wallonie" ? "Catégorie" : "Categorie",
        value: region === "wallonie" ? walloonCategory(q) : String(resolveFlemishCategory(q, 2027).category ?? "—"),
      },
    ],
    sections: [
      {
        title: t(region, "Labelinschatting en stappenpad", "Estimation du label et étapes"),
        body: calc.sequence.join(" "),
        items: calc.sequence,
      },
      {
        title: region === "vlaanderen" ? "Renovatieplicht" : region === "wallonie" ? "Avant l'audit logement" : "Label en planning",
        body:
          region === "vlaanderen"
            ? calc.obligation ?? "Bij aankoop van label E of F geldt in Vlaanderen: binnen 6 jaar naar label D."
            : region === "wallonie"
              ? `Cette check n'est pas un audit logement et pas un certificat PEB. Un audit logement est en principe requis pour Rénopack/Rénoprêt. Saut visé: ${needed ?? "selon le label actuel"}. Catégorie ${walloonCategory(q)}.`
              : "Dit is geen officieel energielabel. Gebruik de uitkomst om te plannen, niet als certificaat.",
        items: wa ? [...wa.reasons, ...wa.warnings] : calc.profileNotes,
      },
      {
        title: t(region, "Investeringsschets", "Esquisse d'investissement"),
        body: `${euro(scenario.investment.low, locale)} – ${euro(scenario.investment.high, locale)}. ${t(region, "Premies geschat", "Aides estimées")}: ${euro(scenario.subsidy, locale)}.`,
      },
    ],
    disclaimer: t(
      region,
      "Dit is geen officieel EPC, energielabel of certificat PEB, en geen audit.",
      "Ceci n'est ni un certificat PEB officiel, ni un audit logement.",
    ),
  };
}

export function buildCheck(product: CheckResult["product"], region: RegionId, q: Questionnaire): CheckResult {
  if (product === "battery") return buildBatteryCheck(region, q);
  if (product === "solar") return buildSolarCheck(region, q);
  if (product === "heatpump") return buildHeatpumpCheck(region, q);
  return buildRenovationCheck(region, q);
}

export function checkTeaser(check: CheckResult): { situation: string; priorities: string[] } {
  return {
    situation: check.verdictReason,
    priorities: check.metrics.slice(0, 2).map((metric) => `${metric.label}: ${metric.value}`),
  };
}
