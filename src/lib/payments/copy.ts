import type { Locale } from "../types";
import type { PackageId } from "./config";

export interface PaymentCopy {
  teaserKicker: string;
  teaserTitle: string;
  teaserLead: string;
  situationTitle: string;
  prioritiesTitle: string;
  lockedHint: string;
  packagesTitle: string;
  packagesLead: string;
  sellerLine: string;
  sellerTodo: string;
  inclVat: string;
  memberPrice: string;
  memberField: string;
  memberHint: string;
  memberApplied: string;
  memberInvalid: string;
  payCta: string;
  demoBanner: string;
  demoPayCta: string;
  demoSkipHint: string;
  consentRequired: string;
  waitingPayment: string;
  paymentPending: string;
  paymentCanceled: string;
  consultationTitle: string;
  consultationBody: string;
  invoiceHint: string;
  names: Record<PackageId, string>;
  descriptions: Record<PackageId, string>;
}

const nl: PaymentCopy = {
  teaserKicker: "Gratis samenvatting",
  teaserTitle: "Uw huidige situatie en eerste prioriteiten",
  teaserLead:
    "Dit is een kosteloze inkijk. Het volledige rapport met scenario's, premies en stappenplan komt vrij na betaling.",
  situationTitle: "Huidige situatie",
  prioritiesTitle: "Eerste prioriteiten",
  lockedHint: "De overige onderdelen van het rapport blijven vergrendeld tot de betaling is bevestigd.",
  packagesTitle: "Kies uw pakket",
  packagesLead: "Alle prijzen zijn in euro en inclusief btw. Verkoper is Shlutu BV.",
  sellerLine: "Verkocht en gefactureerd door Shlutu BV.",
  sellerTodo: "KVK, adres en btw-nummer volgen zodra ze zijn aangeleverd.",
  inclVat: "incl. btw",
  memberPrice: "Ledenprijs",
  memberField: "Ledencode",
  memberHint: "Heeft u een ledencode? Vul die in voor het digitale rapport of de batterijcheck. Er is geen ledenlogin.",
  memberApplied: "Ledencode aanvaard. De ledenprijs is toegepast.",
  memberInvalid: "Deze ledencode is niet geldig.",
  payCta: "Verder naar betalen",
  demoBanner:
    "Demomodus: er zijn nog geen Stripe-sleutels ingesteld. U kunt de betaalstap simuleren. Er wordt niets afgeschreven.",
  demoPayCta: "Simuleer betaling (demo)",
  demoSkipHint: "In demomodus is de betaalstap gesimuleerd en duidelijk gemarkeerd. Dit is geen echte betaling.",
  consentRequired: "Vink de verplichte instemming aan voordat u betaalt.",
  waitingPayment: "Betaling wordt bevestigd. Het rapport opent zodra de bevestiging binnen is.",
  paymentPending: "De betaling is nog niet bevestigd. Vernieuw deze pagina over een ogenblik.",
  paymentCanceled: "De betaling is geannuleerd. U kunt opnieuw een pakket kiezen.",
  consultationTitle: "Afspraak volgt",
  consultationBody:
    "Bedankt. Shlutu BV neemt contact met u op om een afspraak te plannen voor het adviesgesprek. Er is nu nog geen online agenda.",
  invoiceHint: "Na betaling ontvangt u een factuur of ontvangstbewijs op het opgegeven e-mailadres.",
  names: {
    battery: "Batterijcheck",
    solar: "Zonnepanelencheck",
    heatpump: "Warmtepompcheck",
    renovation: "Renovatie/EPC-check",
    digital: "Digitaal AI-rapport",
    phone: "Rapport + telefonisch adviesgesprek",
    home: "Rapport + adviesgesprek aan huis",
  },
  descriptions: {
    battery: "Zelfverbruik, capaciteitstarief, contract en terugverdientijd van een thuisbatterij.",
    solar: "Geschikt dak, opbrengst, zelfverbruik, terugverdientijd en optie batterij.",
    heatpump: "Geschiktheid, type, kosten, besparing en premies voor een warmtepomp.",
    renovation: "Labelinschatting, renovatieplicht of voorcheck, en een stappenpad.",
    digital: "Het volledige 9-delige rapport, digitaal geleverd op uw rapportlink.",
    phone: "Het volledige rapport plus een telefonisch adviesgesprek. Wij nemen contact op voor een afspraak.",
    home: "Het volledige rapport plus een adviesgesprek aan huis. Wij nemen contact op voor een afspraak.",
  },
};

const fr: PaymentCopy = {
  teaserKicker: "Résumé gratuit",
  teaserTitle: "Votre situation actuelle et les premières priorités",
  teaserLead:
    "Ceci est un aperçu gratuit. Le rapport complet, avec scénarios, aides et plan d'action, s'ouvre après paiement.",
  situationTitle: "Situation actuelle",
  prioritiesTitle: "Premières priorités",
  lockedHint: "Les autres parties du rapport restent verrouillées jusqu'à la confirmation du paiement.",
  packagesTitle: "Choisissez votre formule",
  packagesLead: "Tous les prix sont en euros et TVA comprise. Le vendeur est Shlutu BV.",
  sellerLine: "Vendu et facturé par Shlutu BV.",
  sellerTodo: "Le numéro d'entreprise, l'adresse et le numéro de TVA suivront dès qu'ils seront fournis.",
  inclVat: "TVA comprise",
  memberPrice: "Prix membre",
  memberField: "Code membre",
  memberHint: "Vous avez un code membre ? Indiquez-le pour le rapport numérique ou le check batterie. Il n'y a pas de connexion membre.",
  memberApplied: "Code membre accepté. Le prix membre est appliqué.",
  memberInvalid: "Ce code membre n'est pas valable.",
  payCta: "Continuer vers le paiement",
  demoBanner:
    "Mode démo: aucune clé Stripe n'est encore configurée. Vous pouvez simuler l'étape de paiement. Aucun montant n'est débité.",
  demoPayCta: "Simuler le paiement (démo)",
  demoSkipHint: "En mode démo, l'étape de paiement est simulée et clairement indiquée. Ce n'est pas un paiement réel.",
  consentRequired: "Cochez le consentement obligatoire avant de payer.",
  waitingPayment: "Le paiement est en cours de confirmation. Le rapport s'ouvre dès que la confirmation arrive.",
  paymentPending: "Le paiement n'est pas encore confirmé. Actualisez cette page dans un instant.",
  paymentCanceled: "Le paiement a été annulé. Vous pouvez choisir à nouveau une formule.",
  consultationTitle: "Rendez-vous à planifier",
  consultationBody:
    "Merci. Shlutu BV vous contacte pour fixer un rendez-vous pour l'entretien de conseil. Il n'y a pas encore d'agenda en ligne.",
  invoiceHint: "Après paiement, vous recevez une facture ou un reçu à l'adresse e-mail indiquée.",
  names: {
    battery: "Check batterie",
    solar: "Check panneaux solaires",
    heatpump: "Check pompe à chaleur",
    renovation: "Check rénovation PEB",
    digital: "Rapport IA numérique",
    phone: "Rapport + entretien téléphonique",
    home: "Rapport + entretien à domicile",
  },
  descriptions: {
    battery: "Autoconsommation, tarif, contrat et retour d'une batterie domestique.",
    solar: "Toiture adaptée, production, autoconsommation, retour et option batterie.",
    heatpump: "Adéquation, type, coûts, économie et aides pour une pompe à chaleur.",
    renovation: "Estimation du label, pré-check et étapes. Pas un certificat PEB.",
    digital: "Le rapport complet en 9 parties, livré en numérique via votre lien.",
    phone: "Le rapport complet plus un entretien téléphonique. Nous vous contactons pour un rendez-vous.",
    home: "Le rapport complet plus un entretien à domicile. Nous vous contactons pour un rendez-vous.",
  },
};

export function paymentCopy(locale: Locale): PaymentCopy {
  return locale === "fr" ? fr : nl;
}
