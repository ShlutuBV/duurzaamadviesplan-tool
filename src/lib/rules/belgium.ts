import type { MeasureId, Questionnaire, RegionId } from "../types";

export type FlemishCategory = 1 | 2 | 3 | 4;
export type WalloonCategory = "C1" | "C2" | "C3" | "C4" | "above" | "unknown";

const VL_LIMITS = {
  2026: { single4: 24750, couple4: 37110, single3: 43240, couple3: 60520, single2: 55020, couple2: 78610, extra: 4420 },
  2027: { single4: 25870, couple4: 38790, single3: 45200, couple3: 63260, single2: 57510, couple2: 82170, extra: 4620 },
} as const;

const LABEL_RANK: Record<string, number> = {
  "A++": 0,
  "A+": 1,
  A: 2,
  B: 3,
  C: 4,
  D: 5,
  E: 6,
  F: 7,
  G: 8,
};

export function estimatedConstructionYear(q: Questionnaire): number | null {
  if (q.constructionYear && q.constructionYear > 1800) return q.constructionYear;
  const map: Record<Questionnaire["constructionPeriod"], number> = {
    before_1945: 1935,
    "1946_1970": 1960,
    "1971_1990": 1980,
    "1991_2005": 1998,
    "2006_2014": 2010,
    "2015_plus": 2018,
  };
  return map[q.constructionPeriod] ?? null;
}

export function dwellingAgeYears(q: Questionnaire, year = 2026): number | null {
  const built = estimatedConstructionYear(q);
  return built ? year - built : null;
}

export function vatRate(q: Questionnaire, id: MeasureId): number {
  const age = dwellingAgeYears(q, 2026);
  const olderThan10 = age == null || age > 10;
  if (id === "heatpump" || id === "hp_boiler") return 0.06;
  if (id === "hybrid") return olderThan10 ? 0.65 * 0.06 + 0.35 * 0.21 : 0.21;
  return olderThan10 ? 0.06 : 0.21;
}

export function exclVat(investmentIncl: number, q: Questionnaire, id: MeasureId): number {
  return investmentIncl / (1 + vatRate(q, id));
}

export function flemishIncomeLimit(category: 2 | 3 | 4, q: Questionnaire, year: 2026 | 2027): number {
  const limits = VL_LIMITS[year];
  const single = q.householdComposition === "single" && q.dependents === 0;
  const base =
    category === 4
      ? single
        ? limits.single4
        : limits.couple4
      : category === 3
        ? single
          ? limits.single3
          : limits.couple3
        : single
          ? limits.single2
          : limits.couple2;
  const extraPeople = q.householdComposition === "single" ? Math.max(0, q.dependents - 1) : q.dependents;
  return base + extraPeople * limits.extra;
}

export function flemishCategoryFromIncome(q: Questionnaire, year: 2026 | 2027): FlemishCategory | null {
  if (q.taxableIncome == null) return null;
  if (q.taxableIncome <= flemishIncomeLimit(4, q, year)) return 4;
  if (q.taxableIncome <= flemishIncomeLimit(3, q, year)) return 3;
  if (q.taxableIncome <= flemishIncomeLimit(2, q, year)) return 2;
  return 1;
}

export function resolveFlemishCategory(q: Questionnaire, year: 2026 | 2027 = 2027): { category: FlemishCategory | null; reason: string } {
  if (q.occupancyStatus === "social_landlord") {
    return { category: 4, reason: "Verhuurder aan een woonmaatschappij: categorie 4." };
  }
  if (q.occupancyStatus === "private_landlord") {
    return {
      category: 1,
      reason: "Private verhuurder: categorie 1. Sinds 1 maart 2026 alleen warmtepomp of warmtepompboiler, tot en met 31 december 2027.",
    };
  }
  if (q.secondProperty) {
    return { category: 1, reason: "Andere woning of bouwgrond volledig in volle eigendom: automatisch categorie 1." };
  }
  const category = flemishCategoryFromIncome(q, year);
  if (category == null) {
    return { category: null, reason: "Belastbaar gezinsinkomen niet ingevuld. De categorie kan niet exact worden bepaald." };
  }
  return {
    category,
    reason: `Eigenaar-bewoner, categorie ${category} op basis van het laatst beschikbare aanslagbiljet en de grenzen van ${year}.`,
  };
}

function connectedBefore(q: Questionnaire, year: number): boolean | null {
  if (q.gridConnectionYear && q.gridConnectionYear > 1800) return q.gridConnectionYear < year;
  const built = estimatedConstructionYear(q);
  if (!built) return null;
  return built < year;
}

function euroBe(value: number): string {
  return `€ ${Math.round(value).toLocaleString("nl-BE")}`;
}

export function flemishPremium(
  q: Questionnaire,
  id: MeasureId,
  investmentIncl: number,
  roofAreaM2: number,
): { amount: number; note: string } {
  const resolved = resolveFlemishCategory(q, 2027);
  const cat = resolved.category;
  const investmentExcl = exclVat(investmentIncl, q, id);

  if (id === "battery") {
    return {
      amount: 0,
      note: "Thuisbatterijpremie gestopt. Het loket is definitief dicht sinds 1 juli 2026. Een thuisbatterij valt niet onder Mijn VerbouwLening. Alleen 6% btw mogelijk bij een woning ouder dan 10 jaar.",
    };
  }
  if (id === "solar") {
    return { amount: 0, note: "Geen premie voor zonnepanelen. Mijn VerbouwLening kan wel voor categorie 2, 3 en 4, onder voorwaarden." };
  }
  if (id === "charger") {
    return { amount: 0, note: "Geen gewestelijke laadpaalpremie. De federale belastingvermindering voor een laadpaal is afgeschaft." };
  }
  if (id === "ventilation") {
    return { amount: 0, note: "Geen aparte Mijn VerbouwPremie voor ventilatie. Ventilatie kan wel een voorwaarde zijn bij glas. Geen Mijn VerbouwLening voor ventilatie." };
  }
  if (cat == null) return { amount: 0, note: resolved.reason };

  if (investmentExcl > 0 && investmentExcl < 1000) {
    return { amount: 0, note: "Mijn VerbouwPremie vraagt een factuur van minstens € 1.000 excl. btw, uitgevoerd door een aannemer." };
  }

  if (id === "roof" || id === "walls" || id === "floor" || id === "windows") {
    if (cat === 1 || cat === 2) {
      return { amount: 0, note: "Sinds 1 maart 2026 geen isolatie- of glaspremie meer voor inkomenscategorie 1 en 2." };
    }
    const before2006 = connectedBefore(q, 2006);
    if (before2006 === false) {
      return { amount: 0, note: "Isolatie- en glaspremie: de woning moet vóór 1 januari 2006 op het elektriciteitsnet zijn aangesloten." };
    }
    const pct = cat === 4 ? 0.5 : 0.35;
    const cap =
      id === "roof" ? (cat === 4 ? 5750 : 4025) : id === "walls" ? (cat === 4 ? 5000 : 3500) : id === "floor" ? (cat === 4 ? 1500 : 1050) : cat === 4 ? 5250 : 3675;
    let amount = Math.min(cap, investmentExcl * pct);
    let note = `Mijn VerbouwPremie categorie ${cat}: ${cat === 4 ? "50%" : "35%"}, plafond ${euroBe(cap)}. Berekend op de factuur excl. btw. Aannemer verplicht, factuur max. 2 jaar oud, 1 keer per 5 jaar per categorie. Geen audit of EPC verplicht.`;
    if (id === "roof" && q.asbestosRoof) {
      const bonus = Math.min(100, Math.max(0, roofAreaM2)) * 8;
      amount = Math.min(investmentExcl * 0.5, amount + bonus);
      note += ` Asbestbonus € 8/m², max. 100 m², totale premie max. 50% van de factuur.`;
    }
    if (before2006 == null) note += " Aansluitjaar onbekend: premie alleen als de aansluiting vóór 2006 ligt.";
    if (id === "roof") note += " Voorwaarde dak: Rd ≥ 4,5.";
    if (id === "walls") note += " Voorwaarde muur: buiten Rd ≥ 3, binnen Rd ≥ 2, spouw λ ≤ 0,065.";
    if (id === "floor") note += " Voorwaarde vloer: Rd ≥ 2.";
    if (id === "windows") note += " Voorwaarde glas: Ug ≤ 1,0, volle deur U ≤ 2,0, ventilatievoorwaarde. Alleen glas vervangen: € 64/m².";
    return { amount: Math.round(amount), note };
  }

  if (id === "heatpump" || id === "hybrid" || id === "hp_boiler") {
    const before2014 = connectedBefore(q, 2014);
    if (before2014 === false && q.permitOlderThan5Years === "no") {
      return { amount: 0, note: "Warmtepomppremie: aangesloten vóór 2014, of omgevingsvergunning ouder dan 5 jaar." };
    }
    const electric = q.heating === "electric";
    const bonus = (cat === 3 || cat === 4) && (electric || (q.noGasArea && id !== "hybrid"));
    let base = 0;
    if (id === "hybrid") base = cat === 4 ? 4000 : cat === 3 ? 3000 : 800;
    else if (id === "hp_boiler") base = cat === 4 ? 1200 : cat === 3 ? 1050 : 450;
    else base = cat === 4 ? 6000 : cat === 3 ? 4500 : 1500;
    if (bonus) base = Math.round(base * 1.5);
    const capPct = cat === 4 ? 0.5 : cat === 3 ? 0.35 : cat === 2 ? 0.25 : 0.2;
    const amount = Math.min(base, investmentExcl * capPct);
    const until = cat === 1 || cat === 2 ? " Aanvraag voor categorie 1 en 2 kan tot en met 31 december 2027." : "";
    const bonusText = bonus
      ? " Inclusief +50% omdat categorie 3 of 4 elektrische verwarming vervangt of, behalve bij hybride, in een gebied zonder aardgas zit."
      : "";
    const condition =
      id === "hybrid"
        ? " Hybride: pakketlabel met seizoensrendement ≥ 110%."
        : id === "hp_boiler"
          ? " Warmtepompboiler: label A+ en thermische opslag. 1 keer per 10 jaar."
          : " Lucht-water: RESCert, label A+ of beter, aanvoer ≤ 55°C, enige centrale verwarming. 1 keer per 10 jaar. Geothermisch: categorie 4 € 8.000, categorie 3 € 6.000, categorie 1 en 2 € 4.000, label A++. Lucht-lucht: categorie 4 € 600, categorie 3 € 450, categorie 1 en 2 € 300, label A+.";
    const permitNote =
      before2014 === true || q.permitOlderThan5Years === "yes" ? "" : " Aansluit- of vergunningsvoorwaarde nog te bevestigen.";
    return {
      amount: Math.round(amount),
      note: `Mijn VerbouwPremie categorie ${cat}: forfait, max. ${Math.round(capPct * 100)}% van de factuur excl. btw.${bonusText}${condition}${until}${permitNote}`,
    };
  }

  return { amount: 0, note: "Geen Mijn VerbouwPremie voor deze maatregel." };
}

export function walloonReferenceIncome(q: Questionnaire): number | null {
  if (q.taxableIncome == null) return null;
  return Math.max(0, q.taxableIncome - 5000 * q.dependents);
}

export function walloonCategory(q: Questionnaire): WalloonCategory {
  if (q.occupancyStatus !== "owner_occupier" || q.rentalIncome) return "C4";
  const ref = walloonReferenceIncome(q);
  if (ref == null) return "unknown";
  if (ref <= 28900) return "C1";
  if (ref <= 41100) return "C2";
  if (ref <= 67100) return "C3";
  if (ref <= 122800) return "C4";
  return "above";
}

export function walloonReductionRate(q: Questionnaire): number {
  const cat = walloonCategory(q);
  const base = cat === "C1" ? 0.45 : cat === "C2" ? 0.35 : cat === "C3" ? 0.1 : 0;
  if (base > 0 && q.ecoMaterials) return Math.round((base + 0.05) * 100) / 100;
  return base;
}

export function walloonEligibleMeasure(id: MeasureId): boolean {
  return id === "roof" || id === "walls" || id === "floor" || id === "windows" || id === "heatpump" || id === "hp_boiler" || id === "ventilation";
}

export function requiredWalloonLabel(currentLabel: string): string | null {
  const label = currentLabel.toUpperCase();
  if (label === "E") return "C";
  if (label === "F" || label === "G") return "D";
  return null;
}

export function labelAtLeast(label: string, minimum: string): boolean {
  const current = LABEL_RANK[label.toUpperCase()];
  const needed = LABEL_RANK[minimum.toUpperCase()];
  if (current == null || needed == null) return false;
  return current <= needed;
}

export interface WalloonCheck {
  eligibleProject: boolean;
  reasons: string[];
  warnings: string[];
}

export function walloonEligibility(q: Questionnaire, currentLabel: string): WalloonCheck {
  const reasons: string[] = [];
  const warnings: string[] = [];
  const age = dwellingAgeYears(q, 2026);
  const label = currentLabel.toUpperCase();
  const cat = walloonCategory(q);

  if (!q.frenchSpeakingWallonia) reasons.push("Le régime vise un bâtiment situé en Wallonie francophone.");
  if (age != null && age <= 15) reasons.push("Le bâtiment doit avoir plus de 15 ans.");
  if (age == null) warnings.push("Âge du bâtiment non confirmé: le régime exige plus de 15 ans.");
  if (!["E", "F", "G"].includes(label)) {
    reasons.push(`Le logement doit partir d'un label PEB E, F ou G. Label retenu: ${label || "inconnu"}. Un logement en D ou mieux n'entre pas dans le régime.`);
  }
  if (label === "E") warnings.push("Depuis un label E, le projet doit atteindre au minimum le label C.");
  if (label === "F" || label === "G") warnings.push("Depuis un label F ou G, le projet doit atteindre au minimum le label D.");
  if (cat === "C1" || cat === "C2" || cat === "C3") {
    if (q.occupancyStatus !== "owner_occupier") reasons.push("Le Rénopack vise le propriétaire occupant.");
    if (!q.soleDwelling || q.secondProperty) reasons.push("Le Rénopack exige que le logement soit l'unique logement.");
    if (q.rentalIncome) reasons.push("Des revenus locatifs excluent le Rénopack.");
    warnings.push("Occupation dans les 24 mois et droit réel sur le logement requis.");
  }
  if (cat === "C4") {
    warnings.push("Catégorie C4, bailleur ou copropriété: Rénoprêt à taux préférentiel, sans réduction. Le taux exact est confirmé à la demande.");
  }
  if (cat === "above") reasons.push("Revenu de référence au-dessus de 122.800 €: hors plafond Rénopack / Rénoprêt.");
  if (cat === "unknown") warnings.push("Revenu non renseigné: la catégorie C1 à C4 n'est pas déterminée.");
  warnings.push(
    cat === "C1"
      ? "Un audit logement de moins d'un an est en principe requis. Pour C1, l'organisme prêteur peut estimer le label. Les frais d'audit peuvent être financés."
      : "Un audit logement de moins d'un an est requis. Les frais d'audit peuvent être financés.",
  );
  warnings.push("Les demandes ouvrent début 2027, avec préinscription ou ouverture à partir du 11 janvier 2027. Le budget annuel est fermé.");

  const incomeOk = cat === "C1" || cat === "C2" || cat === "C3" || cat === "C4";
  return { eligibleProject: reasons.length === 0 && incomeOk, reasons, warnings };
}

export function vatNote(region: RegionId, q: Questionnaire, id: MeasureId): string {
  if (region === "nederland") return "";
  const age = dwellingAgeYears(q, 2026);
  const olderThan10 = age == null ? null : age > 10;
  const fr = region === "wallonie";
  if (id === "heatpump" || id === "hp_boiler") {
    return fr
      ? "TVA 6% pour pompe à chaleur et boiler thermodynamique de 2026 à 2030, aussi si le logement a moins de 10 ans. À faire confirmer par l'installateur ou le SPF Finances."
      : "6% btw op warmtepomp en warmtepompboiler van 2026 tot en met 2030, ook bij een woning jonger dan 10 jaar. Laat dit bevestigen door de installateur of FOD Financiën.";
  }
  if (id === "hybrid") {
    if (olderThan10 === false) return fr ? "Pompe hybride dans un logement de moins de 10 ans: TVA 21%." : "Hybride warmtepomp in een woning jonger dan 10 jaar: 21% btw.";
    return fr
      ? "Pompe hybride, logement de plus de 10 ans: forfait 65% à 6% et 35% à 21%, ou facture scindée."
      : "Hybride warmtepomp, woning ouder dan 10 jaar: forfait 65% aan 6% en 35% aan 21%, of gesplitste factuur.";
  }
  if (olderThan10 === false) {
    return fr
      ? "Logement de moins de 10 ans: TVA 21% sur la rénovation, sauf régime pompe à chaleur."
      : "Woning jonger dan 10 jaar: 21% btw op renovatie, behalve het warmtepompstelsel.";
  }
  return fr
    ? "TVA 6% si le logement a plus de 10 ans, pour un logement privé, avec fourniture et pose par l'entrepreneur. Matériaux achetés soi-même: 21%. Aussi pour photovoltaïque, batterie et borne en rénovation."
    : "6% btw als de woning ouder is dan 10 jaar, privéwoning, aannemer levert en plaatst. Zelf gekocht materiaal: 21%. Geldt ook voor zonnepanelen, thuisbatterij en laadpaal als renovatiewerk.";
}

export function flemishLoan(q: Questionnaire, investment: number, premiums: number): { eligible: boolean; amount: number; rate: string; detail: string } {
  const cat = resolveFlemishCategory(q, 2027).category;
  if (q.secondProperty || cat === 1 || cat == null) {
    return {
      eligible: false,
      amount: 0,
      rate: "—",
      detail: "Mijn VerbouwLening is er alleen voor categorie 2, 3 en 4, zonder andere woning of bouwgrond volledig in eigendom. Categorie 1 is uitgesloten.",
    };
  }
  const rate = cat === 4 ? "0%" : cat === 3 ? "0,5%" : "1,5%";
  const net = Math.max(0, investment - premiums);
  const amount = net >= 4000 ? Math.min(60000, Math.round(net)) : 0;
  return {
    eligible: true,
    amount,
    rate,
    detail: `Mijn VerbouwLening categorie ${cat}: rente ${rate} in 2026 en op 1 januari 2027. Lening € 4.000 tot € 60.000, max. 25 jaar, geen dossierkosten. Aanvragen vóór de start van de werken, op offertes van max. 6 maanden oud. Gekregen premies gaan van het leenbedrag af. Indicatief leenbedrag voor het aanbevolen scenario: ${amount ? euroBe(amount) : "onder de ondergrens van € 4.000"}. Zonnepanelen kunnen meetellen bij omvormer ≤ 10 kVA, digitale meter, dakisolatie Rd ≥ 4,5, geen asbestdak, RESCert en geen uitbreiding. Thuisbatterij, ventilatie en laadpaal vallen er niet onder.`,
  };
}

export function walloonLoan(q: Questionnaire, eligibleWorks: number): { cap: number; amount: number; reduction: number; detail: string } {
  const cap = q.propertyType === "apartment" ? 60000 : 75000;
  const amount = Math.min(cap, Math.max(0, Math.round(eligibleWorks)));
  const rate = walloonReductionRate(q);
  const reduction = Math.round(amount * rate);
  return {
    cap,
    amount,
    reduction,
    detail: `Plafond de prêt: ${cap.toLocaleString("fr-BE")} € pour ${q.propertyType === "apartment" ? "un appartement" : "une maison"}, durée jusqu'à 30 ans. Montant indicatif des travaux éligibles financés: ${amount.toLocaleString("fr-BE")} €.`,
  };
}

export function flemishProfileNotes(q: Questionnaire): string[] {
  const y2026 = resolveFlemishCategory(q, 2026);
  const y2027 = resolveFlemishCategory(q, 2027);
  const limits = `Grenzen 2027: categorie 4 alleenstaande ≤ € 25.870, koppel of alleenstaande + 1 ≤ € 38.790; categorie 3 ≤ € 45.200 / € 63.260; categorie 2 ≤ € 57.510 / € 82.170. Extra persoon ten laste: + € 4.620. Grenzen 2026: € 24.750 / € 37.110, € 43.240 / € 60.520, € 55.020 / € 78.610, extra + € 4.420.`;
  return [
    y2027.reason,
    limits,
    y2026.category !== y2027.category
      ? `Met de grenzen van 2026 zou dit profiel in categorie ${y2026.category ?? "onbekend"} vallen. Tot en met 31 december 2026 gelden de grenzen van 2026; vanaf 1 januari 2027 de grenzen van 2027. De raming gebruikt 2027.`
      : "De inkomensgrenzen van 2026 en 2027 geven voor dit profiel dezelfde categorie. De raming gebruikt de grenzen van 2027, die op 1 januari 2027 ingaan.",
    "Gestopt: thuisbatterijpremie sinds 1 juli 2026, zonnepanelenpremie, zonneboilerpremie sinds 30 juni 2025, Mijn EPC-labelpremie voor nieuwe trajecten sinds 1 juli 2026, federale belastingvermindering laadpaal, vermindering onroerende voorheffing voor energiezuinige gebouwen en verlaagd registratierecht IER.",
    "Mijn VerbouwBegeleiding via het Energiehuis geeft gratis advies. Gemeentelijke premies altijd lokaal nakijken, bijvoorbeeld via premiezoeker.be.",
    "Gas- of stookolieketel: 21% btw sinds 29 juli 2025.",
  ];
}

export function walloonProfileNotes(q: Questionnaire, currentLabel: string): string[] {
  const cat = walloonCategory(q);
  const ref = walloonReferenceIncome(q);
  const check = walloonEligibility(q, currentLabel);
  const rate = walloonReductionRate(q);
  return [
    `Catégorie retenue: ${cat}. Revenu de référence: ${ref == null ? "non renseigné" : `${Math.round(ref).toLocaleString("fr-BE")} €`} (revenu imposable moins 5.000 € par personne à charge).`,
    "Depuis le 1er octobre 2026, les Primes Habitation sont arrêtées. L'aide passe par un prêt SWCS ou Fonds du Logement pour un projet global. Il n'y a plus de prime séparée par mesure.",
    cat === "C1" || cat === "C2" || cat === "C3"
      ? `Rénopack: taux 0% et réduction de ${Math.round(rate * 100)}% du montant à rembourser sur les travaux éligibles${q.ecoMaterials ? ", y compris +5 points pour écomatériaux biosourcés sur toute l'isolation de l'enveloppe sauf les châssis" : ""}.`
      : cat === "C4"
        ? "Rénoprêt: taux préférentiel à confirmer à la demande, sans réduction du montant à rembourser."
        : "Pas de réduction Rénopack chiffrée pour ce profil.",
    "Plafond de prêt: 75.000 € pour une maison, 60.000 € pour un appartement, durée jusqu'à 30 ans.",
    ...check.reasons,
    ...check.warnings,
    "Travaux éligibles à la réduction: toiture, isolation des murs et du sol, châssis et portes, chauffage et eau chaude performants sans carbone, ventilation complète, protections solaires extérieures, conformité électricité/gaz, humidité/stabilité, audit et accompagnement. Photovoltaïque, batterie et borne ne donnent pas droit à la réduction.",
    "MEBAR, via le CPAS, pour les revenus les plus bas jusqu'au revenu d'intégration + 30%: jusqu'à 2.000 € ou 4.000 € pour isolation, châssis ou pompe à chaleur.",
    "Régime transitoire des anciennes primes: uniquement pour un devis ou bon de commande signé au plus tard le 13 février 2025, demande possible jusqu'au 30 septembre 2027.",
    "Vérifier aussi les aides communales.",
    "Plan Rénovation Durable est un conseil personnalisé privé. Ce n'est pas un rapport officiel. L'audit logement désigne uniquement la condition officielle du régime wallon.",
  ];
}

export const WA_CRITICAL_WARNING =
  "Avertissement: ne commencez aucun travail et ne payez aucun acompte avant la signature du contrat de crédit. Sinon, le droit à l'aide est perdu. Le budget annuel est fermé.";
