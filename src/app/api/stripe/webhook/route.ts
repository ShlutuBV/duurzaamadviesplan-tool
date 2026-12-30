import Stripe from "stripe";
import { stripeSecretKey, stripeWebhookSecret } from "@/lib/payments/config";
import { getPayment, getPaymentBySession, markPaymentPaid } from "@/lib/payments/store";
import { unlockFromStripeEvent, type StripeLikeEvent } from "@/lib/payments/webhook";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const secret = stripeWebhookSecret();
  if (!secret) {
    return Response.json({ error: "STRIPE_WEBHOOK_SECRET is not set" }, { status: 503 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) return Response.json({ error: "Missing signature" }, { status: 400 });

  const payload = await request.text();
  let event: StripeLikeEvent;
  try {
    const stripe = new Stripe(stripeSecretKey() || "sk_test_webhook_verification");
    event = stripe.webhooks.constructEvent(payload, signature, secret) as unknown as StripeLikeEvent;
  } catch {
    return Response.json({ error: "Invalid signature" }, { status: 400 });
  }

  const unlock = unlockFromStripeEvent(event);
  if (!unlock) return Response.json({ received: true, unlocked: false });

  const payment = (await getPayment(unlock.reportId)) ?? (await getPaymentBySession(unlock.sessionId));
  if (!payment) return Response.json({ received: true, unlocked: false });

  await markPaymentPaid({
    reportId: payment.reportId,
    stripeSessionId: unlock.sessionId,
    stripePaymentIntent: unlock.paymentIntent,
    customerEmail: unlock.customerEmail,
    customerName: unlock.customerName,
    companyName: unlock.companyName,
    vatNumber: unlock.vatNumber,
    demo: false,
  });

  return Response.json({ received: true, unlocked: true });
}
