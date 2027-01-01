import type { Locale } from "./types";

export const PARTNER_CONSENT_VERSION = "2026-12-partner-v1";

export const PARTNER_CATEGORIES = ["solar", "battery", "heatpump", "insulation", "roof"] as const;
export type PartnerCategory = (typeof PARTNER_CATEGORIES)[number];

export interface PartnerConsentCopy {
  title: string;
  body: string;
  privacy: string;
  privacyHref: string;
  categories: Record<PartnerCategory, string>;
  lawyerNote: string;
}

const nl: PartnerConsentCopy = {
  title: "Toestemming voor contact door installatiepartners (optioneel)",
  body: "Ik geef Shlutu BV toestemming om mijn contactgegevens door te geven aan installatiepartners voor zonnepanelen, batterijen, warmtepompen, isolatie of dakwerken, zodat zij contact kunnen opnemen voor een offerte. Shlutu BV kan daarvoor een vergoeding ontvangen. Ik word alleen gecontacteerd als ik dit zelf aanvink. Ik kan deze toestemming altijd intrekken. Het rapport werkt ook zonder deze toestemming.",
  privacy: "Privacyverklaring",
  privacyHref: "/privacy",
  categories: {
    solar: "Zonnepanelen",
    battery: "Batterijen",
    heatpump: "Warmtepompen",
    insulation: "Isolatie",
    roof: "Dak",
  },
  lawyerNote: "Deze toestemmingstekst moet door een jurist worden nagekeken.",
};

const fr: PartnerConsentCopy = {
  title: "Consentement pour un contact par des partenaires d'installation (facultatif)",
  body: "J'autorise Shlutu BV à transmettre mes coordonnées à des partenaires d'installation pour panneaux solaires, batteries, pompes à chaleur, isolation ou toiture, afin qu'ils puissent me contacter pour un devis. Shlutu BV peut recevoir une rémunération pour cela. Je ne suis contacté que si je coche moi-même cette case. Je peux retirer ce consentement à tout moment. Le rapport fonctionne aussi sans ce consentement.",
  privacy: "Déclaration de confidentialité",
  privacyHref: "/privacy?lang=fr",
  categories: {
    solar: "Panneaux solaires",
    battery: "Batteries",
    heatpump: "Pompes à chaleur",
    insulation: "Isolation",
    roof: "Toiture",
  },
  lawyerNote: "Ce texte de consentement doit être relu par un juriste.",
};

export function partnerConsentCopy(locale: Locale): PartnerConsentCopy {
  return locale === "fr" ? fr : nl;
}

export function sanitizeCategories(input: unknown): PartnerCategory[] {
  if (!Array.isArray(input)) return [];
  return PARTNER_CATEGORIES.filter((category) => input.includes(category));
}
