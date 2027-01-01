import type { Locale } from "../types";
import type { PackageId } from "./config";

/**
 * JURIDISCHE TEKSTEN — moeten door een jurist worden nagekeken vóór livegang.
 * Deze formuleringen zijn een werkversie voor de betaalstap, geen definitief advies.
 */
export const LEGAL_TEXTS_NEED_LAWYER_REVIEW = true;

export interface LegalCopy {
  digitalWaiver: string;
  consultationWithdrawal: string;
  consultationEarlyStart: string;
}

const nl: LegalCopy = {
  digitalWaiver:
    "Ik ga uitdrukkelijk akkoord dat de digitale inhoud van het rapport onmiddellijk na betaling wordt geleverd. Ik erken dat ik daardoor afstand doe van mijn herroepingsrecht voor dit digitale rapport.",
  consultationWithdrawal:
    "Voor het adviesgesprek heb ik 14 dagen herroepingsrecht. Ik kan Shlutu BV vragen om eerder te starten. Als het gesprek binnen de herroepingstermijn plaatsvindt, kan een evenredig bedrag verschuldigd zijn voor het reeds geleverde deel.",
  consultationEarlyStart:
    "Ik vraag dat het adviesgesprek mag starten binnen de herroepingstermijn van 14 dagen, als dat eerder uitkomt.",
};

const fr: LegalCopy = {
  digitalWaiver:
    "J'accepte expressément que le contenu numérique du rapport soit fourni immédiatement après le paiement. Je reconnais ainsi renoncer à mon droit de rétractation pour ce rapport numérique.",
  consultationWithdrawal:
    "Pour l'entretien de conseil, je dispose d'un délai de rétractation de 14 jours. Je peux demander à Shlutu BV de commencer plus tôt. Si l'entretien a lieu pendant ce délai, un montant proportionnel peut être dû pour la partie déjà fournie.",
  consultationEarlyStart:
    "Je demande que l'entretien de conseil puisse commencer pendant le délai de rétractation de 14 jours, si cela convient plus tôt.",
};

export function legalCopy(locale: Locale): LegalCopy {
  return locale === "fr" ? fr : nl;
}

export function requiredConsents(packageId: PackageId): {
  digitalWaiver: true;
  consultationEarlyStart: boolean;
} {
  return {
    digitalWaiver: true,
    consultationEarlyStart: packageId === "phone" || packageId === "home",
  };
}

export function consentsSatisfied(
  packageId: PackageId,
  input: { digitalWaiver?: unknown; consultationEarlyStart?: unknown },
): boolean {
  if (input.digitalWaiver !== true) return false;
  if (packageId === "phone" || packageId === "home") return input.consultationEarlyStart === true;
  return true;
}
