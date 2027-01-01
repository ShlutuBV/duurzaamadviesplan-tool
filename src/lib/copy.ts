import type { Locale, RegionId } from "./types";

const nl = {
  landingKicker: "Persoonlijk advies op maat",
  landingTitle: "Een renovatieplan dat rekent met uw woning, uw comfort en uw echte verbruik.",
  landingLead:
    "Kies uw regio. Elke editie heeft eigen regels, premies, labels en berekeningen. Het advies is transparant over aannames en zegt ook wanneer u iets beter nog niet doet.",
  openTool: "Open de vragenlijst",
  disclaimer:
    "De cijfers zijn indicatief op basis van uw invoer. Dit is geen offerte en geen officieel EPC, energielabel of certificat PEB.",
  steps: [
    "Woningprofiel",
    "Schil & comfort",
    "Installaties",
    "Verbruik & contract",
    "Prioriteiten",
    "Planning & budget",
    "Verdieping",
  ],
  next: "Volgende",
  back: "Vorige",
  generateQuestions: "Maak verdiepingsvragen",
  generateReport: "Bekijk de gratis samenvatting",
  demoRenovation: "Demo: renovatie woning",
  demoSolar: "Demo: zonnepanelen zonder batterij",
  saveHint: "Uw antwoorden blijven bewaard in deze browser.",
  unknown: "Weet ik niet",
  estimated: "Ingevuld op basis van de bouwperiode",
  print: "Print of bewaar als PDF",
  newAdvice: "Nieuw advies",
  demoBanner: "Demo-synthese: er is nog geen AI-sleutel ingesteld. De cijfers komen uit de regionale rekenkern. Zodra een sleutel beschikbaar is, schakelt het rapport over naar live AI-tekst.",
  liveBanner: "De toelichting is live geschreven op basis van uw antwoorden en de regionale rekenkern.",
  voucherTitle: "Partnerkorting bij uitvoering",
  voucherBody:
    "Als u later werken laat uitvoeren door een aangesloten installatiepartner, kan die partner een voorwaardelijke installatiekorting geven. De korting hangt af van de opdracht, is niet inwisselbaar tegen geld, en geldt alleen bij uitvoering. Zonder opdracht blijft het advies een aparte dienst. Bedragen zijn configureerbaar en worden pas definitief in een offerte van de partner.",
  reportMissing: "Dit rapport is niet gevonden.",
};

const fr = {
  landingKicker: "Conseil personnalisé sur mesure",
  landingTitle: "Un plan de rénovation qui tient compte du logement, du confort et de la consommation réelle.",
  landingLead:
    "Choisissez votre région. Chaque édition a ses règles, aides, labels et calculs. Le conseil est transparent sur les hypothèses et dit aussi quand il vaut mieux attendre.",
  openTool: "Ouvrir le questionnaire",
  disclaimer:
    "Les chiffres sont indicatifs et basés sur vos réponses. Ceci n'est ni un devis, ni un certificat PEB officiel.",
  steps: [
    "Profil du logement",
    "Enveloppe & confort",
    "Installations",
    "Consommation & contrat",
    "Priorités",
    "Planning & budget",
    "Approfondissement",
  ],
  next: "Suivant",
  back: "Retour",
  generateQuestions: "Préparer les questions",
  generateReport: "Voir le résumé gratuit",
  demoRenovation: "Démo: logement à rénover",
  demoSolar: "Démo: panneaux sans batterie",
  saveHint: "Vos réponses restent enregistrées dans ce navigateur.",
  unknown: "Je ne sais pas",
  estimated: "Prérempli selon la période de construction",
  print: "Imprimer ou enregistrer en PDF",
  newAdvice: "Nouveau conseil",
  demoBanner:
    "Synthèse de démonstration: aucune clé IA n'est encore configurée. Les chiffres viennent du moteur régional. Dès qu'une clé est disponible, le texte passe en rédaction IA.",
  liveBanner: "Le texte a été rédigé en direct à partir de vos réponses et du moteur régional.",
  voucherTitle: "Remise partenaire à l'exécution",
  voucherBody:
    "Si vous faites ensuite réaliser des travaux par un partenaire d'installation affilié, ce partenaire peut accorder une remise conditionnelle sur la facture d'installation. Elle dépend de la commande, n'est pas convertible en argent et ne s'applique qu'à l'exécution. Sans commande, le conseil reste une prestation distincte. Les montants sont configurables et ne deviennent définitifs que dans le devis du partenaire.",
  reportMissing: "Ce rapport est introuvable.",
};

export function copyFor(region: RegionId) {
  return region === "wallonie" ? fr : nl;
}

export function localeOf(region: RegionId): Locale {
  return region === "wallonie" ? "fr" : "nl";
}

export const optionLabels = {
  nl: {
    propertyType: { detached: "Vrijstaand", semi: "Halfopen", corner: "Hoekwoning", terraced: "Rijwoning", apartment: "Appartement" },
    period: {
      before_1945: "Voor 1945",
      "1946_1970": "1946–1970",
      "1971_1990": "1971–1990",
      "1991_2005": "1991–2005",
      "2006_2014": "2006–2014",
      "2015_plus": "2015 of later",
    },
    roofType: { pitched: "Schuin", flat: "Plat", combined: "Combinatie" },
    orientation: { south: "Zuid", southwest: "Zuidwest", southeast: "Zuidoost", east: "Oost", west: "West", eastwest: "Oost-west", north: "Noord", unknown: "Weet ik niet" },
    shading: { none: "Geen", light: "Beperkt", heavy: "Zwaar" },
    ownership: { owner: "Eigenaar", buyer: "Recent gekocht", future_buyer: "Toekomstige koper" },
    insulation: { none: "Geen", poor: "Beperkt", moderate: "Matig", good: "Goed", excellent: "Zeer goed", unknown: "Weet ik niet" },
    glazing: { single: "Enkel", double: "Dubbel", hr: "HR++ / HR-glas", triple: "Driedubbel", unknown: "Weet ik niet" },
    windowAge: { lt5: "Jonger dan 5 jaar", "5_15": "5–15 jaar", gt15: "Ouder dan 15 jaar", unknown: "Weet ik niet" },
    heating: {
      gas_condensing: "Condenserende gasketel",
      gas_old: "Oudere gasketel",
      oil: "Stookolie / mazout",
      heatpump_air: "Lucht-water warmtepomp",
      heatpump_ground: "Bodemwarmtepomp",
      hybrid: "Hybride warmtepomp",
      electric: "Elektrische verwarming",
      district: "Warmtenet",
      pellet: "Pellets",
      none: "Geen centrale verwarming",
    },
    boilerAge: { lt5: "Jonger dan 5 jaar", "5_15": "5–15 jaar", "15_25": "15–25 jaar", gt25: "Ouder dan 25 jaar", unknown: "Weet ik niet", na: "Niet van toepassing" },
    hotWater: { combi: "Combiketel", separate: "Aparte boiler", solar: "Zonneboiler", electric: "Elektrische boiler", heatpump_boiler: "Warmtepompboiler", unknown: "Weet ik niet" },
    ventilation: { natural: "Natuurlijk", mechanical_c: "Mechanische afvoer", balanced_d: "Balans met WTW", unknown: "Weet ik niet" },
    contract: { fixed: "Vast", variable: "Variabel", dynamic: "Dynamisch" },
    yesNoPlan: { yes: "Ja", no: "Nee", planned: "Gepland binnen 3 jaar" },
    budget: { lt10: "Tot € 10.000", "10_25": "€ 10.000–25.000", "25_50": "€ 25.000–50.000", "50_80": "€ 50.000–80.000", gt80: "Meer dan € 80.000", unknown: "Nog niet bepaald" },
    payback: { short: "Kort, liefst binnen 8 jaar", medium: "Middellang, 8–15 jaar", long: "Lang, als comfort of verplichting voorgaat" },
    incomeVl: { unknown: "Zeg ik liever niet", low: "Categorie 4, laagste inkomen", midlow: "Categorie 3", midhigh: "Categorie 2", high: "Categorie 1, hoogste inkomen" },
    incomeNl: { unknown: "Zeg ik liever niet", low: "Verzamelinkomen onder € 60.000", midlow: "Rond € 60.000", midhigh: "Boven € 60.000", high: "Ruim boven € 60.000" },
    incomeWa: { unknown: "Je préfère ne pas le dire", low: "C1", midlow: "C2", midhigh: "C3", high: "C4" },
  },
  fr: {
    propertyType: { detached: "4 façades", semi: "3 façades", corner: "Coin", terraced: "Mitoyen", apartment: "Appartement" },
    period: {
      before_1945: "Avant 1945",
      "1946_1970": "1946–1970",
      "1971_1990": "1971–1990",
      "1991_2005": "1991–2005",
      "2006_2014": "2006–2014",
      "2015_plus": "2015 ou après",
    },
    roofType: { pitched: "Inclinée", flat: "Plate", combined: "Mixte" },
    orientation: { south: "Sud", southwest: "Sud-ouest", southeast: "Sud-est", east: "Est", west: "Ouest", eastwest: "Est-ouest", north: "Nord", unknown: "Je ne sais pas" },
    shading: { none: "Aucune", light: "Légère", heavy: "Importante" },
    ownership: { owner: "Propriétaire", buyer: "Achat récent", future_buyer: "Futur acquéreur" },
    insulation: { none: "Aucune", poor: "Faible", moderate: "Moyenne", good: "Bonne", excellent: "Très bonne", unknown: "Je ne sais pas" },
    glazing: { single: "Simple", double: "Double", hr: "Haut rendement", triple: "Triple", unknown: "Je ne sais pas" },
    windowAge: { lt5: "Moins de 5 ans", "5_15": "5–15 ans", gt15: "Plus de 15 ans", unknown: "Je ne sais pas" },
    heating: {
      gas_condensing: "Chaudière gaz à condensation",
      gas_old: "Ancienne chaudière gaz",
      oil: "Mazout",
      heatpump_air: "Pompe à chaleur air-eau",
      heatpump_ground: "Pompe à chaleur géothermique",
      hybrid: "Pompe à chaleur hybride",
      electric: "Chauffage électrique",
      district: "Réseau de chaleur",
      pellet: "Pellets",
      none: "Pas de chauffage central",
    },
    boilerAge: { lt5: "Moins de 5 ans", "5_15": "5–15 ans", "15_25": "15–25 ans", gt25: "Plus de 25 ans", unknown: "Je ne sais pas", na: "Sans objet" },
    hotWater: { combi: "Chaudière mixte", separate: "Boiler séparé", solar: "Boiler solaire", electric: "Boiler électrique", heatpump_boiler: "Boiler thermodynamique", unknown: "Je ne sais pas" },
    ventilation: { natural: "Naturelle", mechanical_c: "Extraction mécanique", balanced_d: "Double flux", unknown: "Je ne sais pas" },
    contract: { fixed: "Fixe", variable: "Variable", dynamic: "Dynamique" },
    yesNoPlan: { yes: "Oui", no: "Non", planned: "Prévu dans les 3 ans" },
    budget: { lt10: "Jusqu'à 10.000 €", "10_25": "10.000–25.000 €", "25_50": "25.000–50.000 €", "50_80": "50.000–80.000 €", gt80: "Plus de 80.000 €", unknown: "Pas encore défini" },
    payback: { short: "Court, de préférence moins de 8 ans", medium: "Moyen, 8–15 ans", long: "Long, si le confort ou l'obligation prime" },
    incomeVl: { unknown: "", low: "", midlow: "", midhigh: "", high: "" },
    incomeNl: { unknown: "", low: "", midlow: "", midhigh: "", high: "" },
    incomeWa: { unknown: "Je préfère ne pas le dire", low: "C1, revenus les plus bas", midlow: "C2", midhigh: "C3", high: "C4" },
  },
};
