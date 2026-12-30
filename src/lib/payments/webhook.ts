export interface StripeLikeEvent {
  type: string;
  data: {
    object: {
      id?: unknown;
      payment_status?: unknown;
      client_reference_id?: unknown;
      customer_email?: unknown;
      customer_details?: {
        email?: unknown;
        name?: unknown;
        tax_ids?: { value?: unknown }[];
      } | null;
      custom_fields?: { key?: unknown; text?: { value?: unknown } | null }[];
      metadata?: Record<string, unknown> | null;
      payment_intent?: unknown;
    };
  };
}

export interface CheckoutUnlock {
  reportId: string;
  sessionId: string;
  paymentIntent: string | null;
  customerEmail: string | null;
  customerName: string | null;
  companyName: string | null;
  vatNumber: string | null;
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

function companyFromFields(fields: StripeLikeEvent["data"]["object"]["custom_fields"]): string | null {
  const field = fields?.find((item) => item.key === "company_name");
  return text(field?.text?.value);
}

function vatFromDetails(details: StripeLikeEvent["data"]["object"]["customer_details"]): string | null {
  const first = details?.tax_ids?.find((item) => text(item.value));
  return text(first?.value);
}

/**
 * Unlock only after Stripe confirms payment. A success redirect is not enough.
 * checkout.session.completed with payment_status unpaid waits for async_payment_succeeded
 * (Bancontact / iDEAL can settle later).
 */
export function unlockFromStripeEvent(event: StripeLikeEvent): CheckoutUnlock | null {
  if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") {
    return null;
  }
  const session = event.data.object;
  if (event.type === "checkout.session.completed" && session.payment_status !== "paid") {
    return null;
  }
  const reportId = text(session.metadata?.reportId) ?? text(session.client_reference_id);
  const sessionId = text(session.id);
  if (!reportId || !sessionId) return null;
  return {
    reportId,
    sessionId,
    paymentIntent: text(session.payment_intent),
    customerEmail: text(session.customer_details?.email) ?? text(session.customer_email),
    customerName: text(session.customer_details?.name),
    companyName: companyFromFields(session.custom_fields),
    vatNumber: vatFromDetails(session.customer_details),
  };
}
