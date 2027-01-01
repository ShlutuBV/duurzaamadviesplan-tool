import assert from "node:assert/strict";
import test from "node:test";
import Stripe from "stripe";
import { unlockFromStripeEvent, type StripeLikeEvent } from "../src/lib/payments/webhook";

function sessionEvent(type: string, overrides: Record<string, unknown> = {}): StripeLikeEvent {
  return {
    type,
    data: {
      object: {
        id: "cs_test_123",
        payment_status: "paid",
        client_reference_id: "report-1",
        customer_email: "klant@example.com",
        customer_details: {
          email: "klant@example.com",
          name: "Ada Lovelace",
          tax_ids: [{ value: "BE0123456789" }],
        },
        custom_fields: [{ key: "company_name", text: { value: "Voorbeeld BV" } }],
        metadata: { reportId: "report-1", packageId: "digital" },
        payment_intent: "pi_123",
        ...overrides,
      },
    },
  };
}

test("checkout.session.completed unlocks only when Stripe marks the session paid", () => {
  const paid = unlockFromStripeEvent(sessionEvent("checkout.session.completed"));
  assert.ok(paid);
  assert.equal(paid?.reportId, "report-1");
  assert.equal(paid?.sessionId, "cs_test_123");
  assert.equal(paid?.customerEmail, "klant@example.com");
  assert.equal(paid?.companyName, "Voorbeeld BV");
  assert.equal(paid?.vatNumber, "BE0123456789");

  const unpaid = unlockFromStripeEvent(sessionEvent("checkout.session.completed", { payment_status: "unpaid" }));
  assert.equal(unpaid, null);
});

test("async Bancontact or iDEAL success also unlocks the report", () => {
  const unlocked = unlockFromStripeEvent(sessionEvent("checkout.session.async_payment_succeeded", { payment_status: "paid" }));
  assert.equal(unlocked?.reportId, "report-1");
});

test("webhook signatures must match STRIPE_WEBHOOK_SECRET", () => {
  const payload = JSON.stringify({
    id: "evt_test",
    object: "event",
    type: "checkout.session.completed",
    data: { object: { id: "cs_test_123", payment_status: "paid" } },
  });
  const secret = "whsec_test_secret";
  const header = Stripe.webhooks.generateTestHeaderString({ payload, secret });
  const stripe = new Stripe("sk_test_webhook_verification");
  const event = stripe.webhooks.constructEvent(payload, header, secret);
  assert.equal(event.type, "checkout.session.completed");
  assert.throws(() => stripe.webhooks.constructEvent(payload, header, "whsec_other"));
});

test("other Stripe events and a success redirect payload do not unlock", () => {
  assert.equal(unlockFromStripeEvent(sessionEvent("checkout.session.expired")), null);
  assert.equal(unlockFromStripeEvent(sessionEvent("payment_intent.succeeded")), null);
  assert.equal(
    unlockFromStripeEvent(
      sessionEvent("checkout.session.completed", { metadata: {}, client_reference_id: "", id: "cs_test_123" }),
    ),
    null,
  );
});
