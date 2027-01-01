import type { Locale, RegionId } from "../types";

export type PackageId = "battery" | "solar" | "heatpump" | "renovation" | "digital" | "phone" | "home";

export interface PackageDefinition {
  id: PackageId;
  amountEur: number;
  memberAmountEur: number | null;
  includesConsultation: boolean;
  consultationKind: "phone" | "home" | null;
}

export interface SellerIdentity {
  legalName: "Shlutu BV";
  /** TODO: vul KVK in wanneer bekend. Niet verzinnen. */
  kvk: string;
  /** TODO: vul het vestigingsadres in wanneer bekend. Niet verzinnen. */
  address: string;
  /** TODO: vul het btw-nummer in wanneer bekend. Niet verzinnen. */
  vatNumber: string;
}

function envNumber(name: string, fallback: number, allowZero = false): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const value = Number(raw.replace(",", "."));
  if (!Number.isFinite(value)) return fallback;
  if (allowZero ? value < 0 : value <= 0) return fallback;
  return value;
}

function envText(name: string): string {
  return process.env[name]?.trim() ?? "";
}

/** Alle pakketprijzen (incl. btw, EUR) staan hier. Overschrijf via env, nergens anders. */
export function paymentPackages(): Record<PackageId, PackageDefinition> {
  return {
    battery: {
      id: "battery",
      amountEur: envNumber("PRICE_BATTERY_EUR", 49),
      memberAmountEur: envNumber("PRICE_BATTERY_MEMBER_EUR", 0, true),
      includesConsultation: false,
      consultationKind: null,
    },
    solar: {
      id: "solar",
      amountEur: envNumber("PRICE_SOLAR_EUR", 49),
      memberAmountEur: null,
      includesConsultation: false,
      consultationKind: null,
    },
    heatpump: {
      id: "heatpump",
      amountEur: envNumber("PRICE_HEATPUMP_EUR", 49),
      memberAmountEur: null,
      includesConsultation: false,
      consultationKind: null,
    },
    renovation: {
      id: "renovation",
      amountEur: envNumber("PRICE_RENOVATION_EUR", 79),
      memberAmountEur: null,
      includesConsultation: false,
      consultationKind: null,
    },
    digital: {
      id: "digital",
      amountEur: envNumber("PRICE_DIGITAL_EUR", 129),
      memberAmountEur: envNumber("PRICE_DIGITAL_MEMBER_EUR", 79),
      includesConsultation: false,
      consultationKind: null,
    },
    phone: {
      id: "phone",
      amountEur: envNumber("PRICE_PHONE_EUR", 249),
      memberAmountEur: null,
      includesConsultation: true,
      consultationKind: "phone",
    },
    home: {
      id: "home",
      amountEur: envNumber("PRICE_HOME_EUR", 349),
      memberAmountEur: null,
      includesConsultation: true,
      consultationKind: "home",
    },
  };
}

export const PACKAGE_IDS: PackageId[] = ["battery", "solar", "heatpump", "renovation", "digital", "phone", "home"];

export function isPackageId(value: unknown): value is PackageId {
  return PACKAGE_IDS.includes(value as PackageId);
}

export function isCheckPackage(value: PackageId): boolean {
  return value === "battery" || value === "solar" || value === "heatpump" || value === "renovation";
}

export function memberDiscountCode(): string {
  return (process.env.MEMBER_DISCOUNT_CODE?.trim() || "LEDEN").toUpperCase();
}

export function stripeSecretKey(): string {
  return process.env.STRIPE_SECRET_KEY?.trim() ?? "";
}

export function stripeWebhookSecret(): string {
  return process.env.STRIPE_WEBHOOK_SECRET?.trim() ?? "";
}

export function stripePublishableKey(): string {
  return process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim() ?? "";
}

/** Live Stripe Checkout alleen als de geheime sleutel gezet is. Anders demomodus. */
export function stripeConfigured(): boolean {
  return stripeSecretKey() !== "";
}

export function paymentsDemoMode(): boolean {
  return !stripeConfigured();
}

export function sellerIdentity(): SellerIdentity {
  return {
    legalName: "Shlutu BV",
    kvk: envText("SELLER_KVK"),
    address: envText("SELLER_ADDRESS"),
    vatNumber: envText("SELLER_VAT"),
  };
}

export function checkoutLocale(region: RegionId): Locale {
  return region === "wallonie" ? "fr" : "nl";
}

export function eurosToCents(amountEur: number): number {
  return Math.round(amountEur * 100);
}

export function priceForPackage(packageId: PackageId, memberApplied: boolean): number {
  const pack = paymentPackages()[packageId];
  if (memberApplied && pack.memberAmountEur !== null) return pack.memberAmountEur;
  return pack.amountEur;
}

export function memberCodeAllowed(packageId: PackageId): boolean {
  return paymentPackages()[packageId].memberAmountEur !== null;
}

export function normalizeMemberCode(value: unknown): string {
  return typeof value === "string" ? value.trim().toUpperCase() : "";
}

export function memberCodeAccepted(code: string): boolean {
  const normalized = normalizeMemberCode(code);
  return normalized !== "" && normalized === memberDiscountCode();
}

export function stripePriceId(packageId: PackageId): string {
  const names: Record<PackageId, string> = {
    battery: "STRIPE_PRICE_BATTERY",
    solar: "STRIPE_PRICE_SOLAR",
    heatpump: "STRIPE_PRICE_HEATPUMP",
    renovation: "STRIPE_PRICE_RENOVATION",
    digital: "STRIPE_PRICE_DIGITAL",
    phone: "STRIPE_PRICE_PHONE",
    home: "STRIPE_PRICE_HOME",
  };
  return envText(names[packageId]);
}

export const CHECKOUT_PAYMENT_METHODS = ["card", "bancontact", "ideal"] as const;
