import assert from "node:assert/strict";
import test from "node:test";
import {
  checkoutLocale,
  eurosToCents,
  memberCodeAccepted,
  memberDiscountCode,
  paymentPackages,
  paymentsDemoMode,
  priceForPackage,
} from "../src/lib/payments/config";
import { consentsSatisfied, legalCopy } from "../src/lib/payments/legal";
import { paymentCopy } from "../src/lib/payments/copy";

test("default package prices include VAT amounts from one config", () => {
  const packages = paymentPackages();
  assert.equal(packages.battery.amountEur, 49);
  assert.equal(packages.battery.memberAmountEur, 0);
  assert.equal(packages.solar.amountEur, 49);
  assert.equal(packages.heatpump.amountEur, 49);
  assert.equal(packages.renovation.amountEur, 79);
  assert.equal(packages.digital.amountEur, 129);
  assert.equal(packages.digital.memberAmountEur, 79);
  assert.equal(packages.phone.amountEur, 249);
  assert.equal(packages.home.amountEur, 349);
  assert.equal(priceForPackage("digital", false), 129);
  assert.equal(priceForPackage("digital", true), 79);
  assert.equal(priceForPackage("battery", true), 0);
  assert.equal(priceForPackage("phone", true), 249);
  assert.equal(eurosToCents(129), 12900);
});

test("env overrides stay on the price config", () => {
  const previous = process.env.PRICE_DIGITAL_EUR;
  process.env.PRICE_DIGITAL_EUR = "139";
  try {
    assert.equal(paymentPackages().digital.amountEur, 139);
  } finally {
    if (previous === undefined) delete process.env.PRICE_DIGITAL_EUR;
    else process.env.PRICE_DIGITAL_EUR = previous;
  }
});

test("member code LEDEN is accepted case-insensitively", () => {
  assert.equal(memberDiscountCode(), "LEDEN");
  assert.equal(memberCodeAccepted("leden"), true);
  assert.equal(memberCodeAccepted("ANDER"), false);
});

test("checkout locale is nl for Flanders and Netherlands, fr for Wallonia", () => {
  assert.equal(checkoutLocale("vlaanderen"), "nl");
  assert.equal(checkoutLocale("nederland"), "nl");
  assert.equal(checkoutLocale("wallonie"), "fr");
});

test("without Stripe keys the payment flow stays in demo mode", () => {
  const previous = process.env.STRIPE_SECRET_KEY;
  delete process.env.STRIPE_SECRET_KEY;
  try {
    assert.equal(paymentsDemoMode(), true);
  } finally {
    if (previous === undefined) delete process.env.STRIPE_SECRET_KEY;
    else process.env.STRIPE_SECRET_KEY = previous;
  }
});

test("digital checkout requires the withdrawal waiver; consultation also needs early-start consent", () => {
  assert.equal(consentsSatisfied("digital", { digitalWaiver: true }), true);
  assert.equal(consentsSatisfied("battery", { digitalWaiver: true }), true);
  assert.equal(consentsSatisfied("digital", { digitalWaiver: false }), false);
  assert.equal(consentsSatisfied("phone", { digitalWaiver: true, consultationEarlyStart: false }), false);
  assert.equal(consentsSatisfied("home", { digitalWaiver: true, consultationEarlyStart: true }), true);
});

test("customer payment copy never uses forbidden compliance phrases", () => {
  for (const locale of ["nl", "fr"] as const) {
    const blob = `${JSON.stringify(paymentCopy(locale))} ${JSON.stringify(legalCopy(locale))}`.toLowerCase();
    assert.equal(blob.includes("onafhankelijk"), false);
    assert.equal(blob.includes("indépendant"), false);
    assert.equal(blob.includes("audit énergétique réglementaire"), false);
    assert.equal(/betaal €?\s*\d+.*krijg/.test(blob), false);
    assert.match(blob, /shlutu bv/);
  }
});
