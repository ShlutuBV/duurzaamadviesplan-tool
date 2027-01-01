import Stripe from "stripe";
import { checkoutLocale, CHECKOUT_PAYMENT_METHODS, eurosToCents, sellerIdentity, stripePriceId, stripeSecretKey, type PackageId } from "./config";
import { paymentCopy } from "./copy";
import type { RegionId } from "../types";

let client: Stripe | null = null;

export function getStripe(): Stripe {
  const key = stripeSecretKey();
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  client ??= new Stripe(key);
  return client;
}

export async function findActivePromotionCode(code: string): Promise<Stripe.PromotionCode | null> {
  const stripe = getStripe();
  const listed = await stripe.promotionCodes.list({ code, active: true, limit: 1 });
  return listed.data[0] ?? null;
}

export async function createCheckoutSession(input: {
  origin: string;
  reportId: string;
  region: RegionId;
  packageId: PackageId;
  amountEur: number;
  memberCode: string;
  promotionCodeId: string | null;
}): Promise<Stripe.Checkout.Session> {
  const stripe = getStripe();
  const locale = checkoutLocale(input.region);
  const copy = paymentCopy(locale);
  const seller = sellerIdentity();
  const priceId = stripePriceId(input.packageId);
  const useCatalogPrice = priceId !== "" && !input.memberCode && !input.promotionCodeId;

  const lineItem: Stripe.Checkout.SessionCreateParams.LineItem = useCatalogPrice
    ? { price: priceId, quantity: 1 }
    : {
        quantity: 1,
        price_data: {
          currency: "eur",
          unit_amount: eurosToCents(input.amountEur),
          tax_behavior: "inclusive",
          product_data: {
            name: copy.names[input.packageId],
            description: `${copy.descriptions[input.packageId]} ${copy.sellerLine}`,
          },
        },
      };

  const discounts: Stripe.Checkout.SessionCreateParams.Discount[] | undefined = input.promotionCodeId
    ? [{ promotion_code: input.promotionCodeId }]
    : undefined;

  return stripe.checkout.sessions.create({
    mode: "payment",
    locale,
    allowed_payment_method_types: [...CHECKOUT_PAYMENT_METHODS],
    billing_address_collection: "required",
    customer_creation: "always",
    tax_id_collection: { enabled: true },
    invoice_creation: {
      enabled: true,
      invoice_data: {
        description: `${copy.names[input.packageId]} — ${seller.legalName}`,
        footer: seller.legalName,
        metadata: { reportId: input.reportId, packageId: input.packageId },
        custom_fields: seller.vatNumber
          ? [{ name: locale === "fr" ? "TVA vendeur" : "Btw verkoper", value: seller.vatNumber }]
          : undefined,
      },
    },
    custom_fields: [
      {
        key: "company_name",
        label: { type: "custom", custom: locale === "fr" ? "Nom de l'entreprise (optionnel)" : "Bedrijfsnaam (optioneel)" },
        type: "text",
        optional: true,
      },
    ],
    custom_text: {
      submit: {
        message:
          locale === "fr"
            ? `Paiement à ${seller.legalName}. ${copy.invoiceHint}`
            : `Betaling aan ${seller.legalName}. ${copy.invoiceHint}`,
      },
    },
    line_items: [lineItem],
    discounts,
    allow_promotion_codes: discounts ? undefined : true,
    client_reference_id: input.reportId,
    metadata: {
      reportId: input.reportId,
      packageId: input.packageId,
      region: input.region,
      memberCode: input.memberCode,
      seller: seller.legalName,
    },
    success_url: `${input.origin}/rapport/${input.reportId}?checkout=success`,
    cancel_url: `${input.origin}/rapport/${input.reportId}?checkout=cancel`,
  });
}
