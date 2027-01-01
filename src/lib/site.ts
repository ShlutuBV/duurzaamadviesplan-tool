import type { Locale, RegionId } from "./types";
import { productPath } from "./products";

export interface SiteCopy {
  chooserTitle: string;
  chooserLead: string;
  compareTitle: string;
  faqTitle: string;
  trustTitle: string;
  trustItems: string[];
  partnerHonesty: string;
  ctaChooser: string;
  ctaPlan: string;
  questions: { id: string; prompt: string; options: { value: string; label: string }[] }[];
  faq: { q: string; a: string }[];
  tableHeaders: string[];
  products: { id: "battery" | "solar" | "heatpump" | "renovation" | "digital" | "phone" | "home"; name: string; price: string; fit: string }[];
}

const nl: SiteCopy = {
  chooserTitle: "Welk rapport past bij mij?",
  chooserLead: "Vier korte vragen. Daarna ziet u welk rapport bij uw woning past. U kunt ook meteen het volledige plan openen.",
  compareTitle: "Vergelijk de rapporten",
  faqTitle: "Veelgestelde vragen",
  trustTitle: "Waar u op kunt rekenen",
  trustItems: [
    "Wij verkopen zelf geen batterijen, zonnepanelen of warmtepompen.",
    "Waar mogelijk rekenen we op uw eigen meterdata.",
    "We zeggen het eerlijk als iets voor u niet rendeert.",
    "U betaalt voor het rapport, niet voor een verkoopgesprek.",
  ],
  partnerHonesty:
    "We werken met installatiepartners. U wordt alleen gecontacteerd als u daar zelf voor kiest. De partnerkorting is een korting van de installatiepartner bij uitvoering, geen cashback.",
  ctaChooser: "Start de keuzehulp",
  ctaPlan: "Open het volledige plan",
  questions: [
    {
      id: "goal",
      prompt: "Waar wilt u vooral duidelijkheid over?",
      options: [
        { value: "battery", label: "Of een thuisbatterij rendeert" },
        { value: "solar", label: "Of zonnepanelen op mijn dak passen" },
        { value: "heatpump", label: "Of een warmtepomp geschikt is" },
        { value: "renovation", label: "Mijn label, renovatieplicht of renovatiepad" },
        { value: "full", label: "Het hele plaatje van de woning" },
      ],
    },
    {
      id: "solar",
      prompt: "Liggen er al zonnepanelen?",
      options: [
        { value: "yes", label: "Ja" },
        { value: "no", label: "Nee" },
      ],
    },
    {
      id: "owner",
      prompt: "Bent u eigenaar of koper van de woning?",
      options: [
        { value: "yes", label: "Ja" },
        { value: "no", label: "Nee" },
      ],
    },
    {
      id: "scope",
      prompt: "Wilt u een gerichte check of een volledig plan?",
      options: [
        { value: "check", label: "Een gerichte check" },
        { value: "full", label: "Het volledige plan" },
      ],
    },
  ],
  faq: [
    { q: "Wat krijg ik?", a: "Een digitaal rapport op uw eigen link. Eerst een gratis samenvatting, daarna het volledige rapport na betaling." },
    { q: "Hoe lang duurt het?", a: "Een check duurt enkele minuten. Het volledige plan vraagt een langere vragenlijst." },
    { q: "Wat gebeurt er met mijn gegevens?", a: "Antwoorden en meterdata worden gebruikt om het rapport te maken. Zie de privacyverklaring." },
    { q: "Hoe zit het herroepingsrecht?", a: "Voor het digitale rapport vraagt u om directe levering en doet u afstand van het herroepingsrecht. Bij een gesprekspakket geldt 14 dagen herroepingsrecht, met de mogelijkheid om eerder te starten. Deze teksten moeten nog door een jurist worden nagekeken." },
    { q: "Hoe werkt de partnerkorting?", a: "Als u later werken laat uitvoeren door een aangesloten installatiepartner, kan die partner een korting geven bij uitvoering. Dat is geen cashback en geen 'betaal nu, krijg later terug'." },
    { q: "Is dit een officiële audit of EPC?", a: "Nee. Dit is geen officieel EPC, energielabel of certificat PEB, en geen audit." },
  ],
  tableHeaders: ["Product", "Prijs incl. btw", "Past bij"],
  products: [
    { id: "battery", name: "Batterijcheck", price: "€ 49, gratis voor leden", fit: "Eigenaars met zonnepanelen" },
    { id: "solar", name: "Zonnepanelencheck", price: "€ 49", fit: "Woningen zonder panelen, vooral vrijstaand" },
    { id: "heatpump", name: "Warmtepompcheck", price: "€ 49", fit: "Wie isolatie en afgifte wil laten toetsen" },
    { id: "renovation", name: "Renovatie/EPC-check", price: "€ 79", fit: "Label, renovatieplicht of renovatiepad" },
    { id: "digital", name: "Volledig plan", price: "€ 129, € 79 met ledencode", fit: "Wie scenario's, premies en stappenplan wil" },
    { id: "phone", name: "Plan + telefonisch gesprek", price: "€ 249", fit: "Wie het plan wil doorspreken" },
    { id: "home", name: "Plan + huisbezoek", price: "€ 349", fit: "Wie een gesprek aan huis wil" },
  ],
};

const fr: SiteCopy = {
  chooserTitle: "Quel rapport me convient ?",
  chooserLead: "Quatre questions courtes. Ensuite vous voyez quel rapport correspond à votre logement. Vous pouvez aussi ouvrir directement le plan complet.",
  compareTitle: "Comparer les rapports",
  faqTitle: "Questions fréquentes",
  trustTitle: "Ce sur quoi vous pouvez compter",
  trustItems: [
    "Nous ne vendons pas nous-mêmes de batteries, de panneaux ou de pompes à chaleur.",
    "Quand c'est possible, nous calculons sur vos propres données de compteur.",
    "Nous le disons clairement si quelque chose n'est pas rentable pour vous.",
    "Vous payez pour le rapport, pas pour un entretien de vente.",
  ],
  partnerHonesty:
    "Nous travaillons avec des partenaires d'installation. Vous n'êtes contacté que si vous le choisissez vous-même. La remise partenaire est une remise du partenaire à l'exécution, pas un remboursement.",
  ctaChooser: "Commencer l'aide au choix",
  ctaPlan: "Ouvrir le plan complet",
  questions: [
    {
      id: "goal",
      prompt: "Sur quoi voulez-vous surtout de la clarté ?",
      options: [
        { value: "battery", label: "Si une batterie est rentable" },
        { value: "solar", label: "Si des panneaux conviennent à ma toiture" },
        { value: "heatpump", label: "Si une pompe à chaleur est adaptée" },
        { value: "renovation", label: "Mon label PEB ou mon parcours de rénovation" },
        { value: "full", label: "La vue d'ensemble du logement" },
      ],
    },
    {
      id: "solar",
      prompt: "Y a-t-il déjà des panneaux ?",
      options: [
        { value: "yes", label: "Oui" },
        { value: "no", label: "Non" },
      ],
    },
    {
      id: "owner",
      prompt: "Êtes-vous propriétaire ou acquéreur ?",
      options: [
        { value: "yes", label: "Oui" },
        { value: "no", label: "Non" },
      ],
    },
    {
      id: "scope",
      prompt: "Voulez-vous un check ciblé ou le plan complet ?",
      options: [
        { value: "check", label: "Un check ciblé" },
        { value: "full", label: "Le plan complet" },
      ],
    },
  ],
  faq: [
    { q: "Que vais-je recevoir ?", a: "Un rapport numérique sur votre propre lien. D'abord un résumé gratuit, ensuite le rapport complet après paiement." },
    { q: "Combien de temps cela prend-il ?", a: "Un check prend quelques minutes. Le plan complet demande un questionnaire plus long." },
    { q: "Que deviennent mes données ?", a: "Les réponses et données de compteur servent à produire le rapport. Voir la déclaration de confidentialité." },
    { q: "Qu'en est-il du droit de rétractation ?", a: "Pour le rapport numérique, vous demandez une livraison immédiate et renoncez au droit de rétractation. Pour une formule avec entretien, le délai est de 14 jours, avec possibilité de commencer plus tôt. Ces textes doivent encore être relus par un juriste." },
    { q: "Comment fonctionne la remise partenaire ?", a: "Si vous faites ensuite réaliser des travaux par un partenaire d'installation affilié, ce partenaire peut accorder une remise à l'exécution. Ce n'est pas un remboursement." },
    { q: "Est-ce un audit officiel ou un certificat PEB ?", a: "Non. Ceci n'est ni un certificat PEB officiel, ni un audit logement." },
  ],
  tableHeaders: ["Produit", "Prix TVA comprise", "Convient pour"],
  products: [
    { id: "battery", name: "Check batterie", price: "49 €, gratuit pour les membres", fit: "Propriétaires avec panneaux" },
    { id: "solar", name: "Check panneaux solaires", price: "49 €", fit: "Logements sans panneaux, surtout 4 façades" },
    { id: "heatpump", name: "Check pompe à chaleur", price: "49 €", fit: "Vérifier isolation et émission" },
    { id: "renovation", name: "Check rénovation PEB", price: "79 €", fit: "Label, pré-check et étapes. Pas un certificat PEB." },
    { id: "digital", name: "Plan complet", price: "129 €, 79 € avec code membre", fit: "Scénarios, aides et plan d'action" },
    { id: "phone", name: "Plan + entretien téléphonique", price: "249 €", fit: "Parcourir le plan ensemble" },
    { id: "home", name: "Plan + visite à domicile", price: "349 €", fit: "Un entretien à domicile" },
  ],
};

export function siteCopy(region: RegionId): SiteCopy {
  return region === "wallonie" ? fr : nl;
}

export function recommendProduct(answers: Record<string, string>): "battery" | "solar" | "heatpump" | "renovation" | "full" {
  if (answers.scope === "full" || answers.goal === "full") return "full";
  if (answers.goal === "battery") return answers.solar === "yes" && answers.owner === "yes" ? "battery" : answers.solar === "no" ? "solar" : "full";
  if (answers.goal === "solar") return answers.solar === "yes" ? "battery" : "solar";
  if (answers.goal === "heatpump" || answers.goal === "renovation") return answers.goal;
  return "full";
}

export function productHref(region: RegionId, product: "battery" | "solar" | "heatpump" | "renovation" | "full"): string {
  return productPath(region, product);
}

export function localeOfRegion(region: RegionId): Locale {
  return region === "wallonie" ? "fr" : "nl";
}
